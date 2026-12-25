import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, execFile } from "node:child_process";
import { promisify } from "node:util";
import { once } from "node:events";
import { cp, mkdtemp, rm } from "node:fs/promises";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MongoClient } from "mongodb";
import { demoAccounts } from "../src/lib/demo-accounts.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const run = promisify(execFile);
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function unusedPort() {
  const server = net.createServer();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const port = server.address().port;
  await new Promise((resolve) => server.close(resolve));
  return port;
}

async function stop(child) {
  if (child && child.exitCode === null) {
    const exited = once(child, "exit");
    child.kill();
    await exited;
  }
}

test("development demo accounts and production sign-in protection", { timeout: 300000 }, async (t) => {
  assert.ok(process.env.MONGOD_BINARY, "Set MONGOD_BINARY to a local mongod executable");
  const dir = await mkdtemp(path.join(os.tmpdir(), "redlink-demo-test-"));
  const appDir = await mkdtemp(path.join(root, ".demo-test-"));
  const mongoPort = await unusedPort();
  const webPort = await unusedPort();
  const mongo = spawn(process.env.MONGOD_BINARY, ["--dbpath", dir, "--port", String(mongoPort), "--bind_ip", "127.0.0.1", "--replSet", "rs0", "--quiet"], { stdio: "ignore" });
  let web;
  let client;
  t.after(async () => {
    await stop(web);
    await client?.close();
    await stop(mongo);
    if (path.dirname(dir) === os.tmpdir() && path.basename(dir).startsWith("redlink-demo-test-")) {
      await rm(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
    }
    if (path.dirname(appDir) === root && path.basename(appDir).startsWith(".demo-test-")) {
      await rm(appDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
    }
  });
  const uri = `mongodb://127.0.0.1:${mongoPort}/?directConnection=true`;
  for (let i = 0; i < 100; i++) {
    try {
      client = await new MongoClient(uri, { serverSelectionTimeoutMS: 300 }).connect();
      break;
    } catch { await delay(100); }
  }
  assert.ok(client, "MongoDB did not start");
  await client.db("admin").command({ replSetInitiate: { _id: "rs0", members: [{ _id: 0, host: `127.0.0.1:${mongoPort}` }] } });
  for (let i = 0; i < 100; i++) {
    if ((await client.db("admin").command({ hello: 1 })).isWritablePrimary) break;
    await delay(100);
  }
  const origin = `http://127.0.0.1:${webPort}`;
  const env = {
    ...process.env, NODE_ENV: "development", MONGODB_URL: uri, MONGODB_NAME: "demo_test",
    BETTER_AUTH_URL: origin, BETTER_AUTH_SECRET: "isolated-test-secret-at-least-32-characters",
    NEXT_PUBLIC_API_URL: "https://api.example.test",
    NEXT_TELEMETRY_DISABLED: "1",
  };
  const seed = () => run(process.execPath, ["scripts/seed-demo-users.mjs"], { cwd: root, env });
  await seed();
  await seed();
  const users = client.db("demo_test").collection("users");
  assert.equal(await users.countDocuments(), 3);
  for (const account of demoAccounts) {
    const user = await users.findOne({ email: account.email });
    assert.equal(user?.role, account.role);
    assert.equal(user?.status, "active");
  }
  // A separate Next.js working directory avoids the developer's .next lock.
  for (const file of ["src", "public", "next.config.ts", "tsconfig.json", "package.json"]) {
    await cp(path.join(root, file), path.join(appDir, file), { recursive: true });
  }
  web = spawn(process.execPath, [path.join(root, "node_modules/next/dist/bin/next"), "dev", "-H", "127.0.0.1", "-p", String(webPort)], { cwd: appDir, env, stdio: "ignore" });
  let ready = false;
  for (let i = 0; i < 150; i++) {
    try { ready = (await fetch(`${origin}/login`)).ok; } catch { /* starting */ }
    if (ready) break;
    await delay(300);
  }
  assert.ok(ready, "Next.js did not start");
  assert.match(await (await fetch(`${origin}/login`)).text(), /Login as admin/i);
  for (const account of demoAccounts) {
    const login = await fetch(`${origin}/api/demo-login`, {
      method: "POST", headers: { origin, "content-type": "application/json" },
      body: JSON.stringify({ role: account.role }),
    });
    assert.equal(login.status, 200, `${account.role} demo login: ${login.ok ? "" : await login.text()}`);
    const cookie = login.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ");
    assert.ok(cookie, "Session cookie missing");
    const session = await (await fetch(`${origin}/api/auth/get-session`, { headers: { cookie } })).json();
    assert.equal(session.user.role, account.role);
    const accessResponse = await fetch(`${origin}/api/auth/token`, { headers: { cookie } });
    assert.equal(accessResponse.status, 200, `${account.role} access token`);
    const { token } = await accessResponse.json();
    assert.equal(typeof token, "string");
    const [encodedHeader, encodedPayload] = token.split(".");
    const tokenHeader = JSON.parse(Buffer.from(encodedHeader, "base64url").toString());
    const tokenPayload = JSON.parse(Buffer.from(encodedPayload, "base64url").toString());
    const jwksResponse = await fetch(`${origin}/api/auth/jwks`);
    assert.equal(jwksResponse.status, 200);
    const jwks = await jwksResponse.json();
    assert.ok(jwks.keys.some((key) => key.kid === tokenHeader.kid));
    assert.equal(tokenPayload.sub, session.user.id);
    assert.equal(tokenPayload.iss, origin);
    assert.equal(tokenPayload.aud, origin);
    assert.ok(tokenPayload.exp > Math.floor(Date.now() / 1000));
    const dashboard = await fetch(`${origin}${account.role === "admin" ? "/admin/dashboard" : "/dashboard"}`, { headers: { cookie }, redirect: "manual" });
    assert.equal(dashboard.status, 200, `${account.role} dashboard`);
    const html = await dashboard.text();
    assert.doesNotMatch(html, /NEXT_REDIRECT/, `${account.role} dashboard redirected`);
  }
  const invalid = await fetch(`${origin}/api/demo-login`, { method: "POST", headers: { origin, "content-type": "application/json" }, body: '{"role":"other"}' });
  assert.equal(invalid.status, 400);
  // Exercise Better Auth directly with production settings, bypassing the shortcut.
  const production = await run(process.execPath, ["--input-type=module", "-e", `
    const { auth } = await import('./src/lib/auth.ts');
    const { demoAccounts } = await import('./src/lib/demo-accounts.mjs');
    for (const account of demoAccounts) {
      const response = await auth.api.signInEmail({ body: { email: account.email, password: account.password }, asResponse: true });
      if (response.ok) throw new Error('Production accepted a demo login');
    }
    process.exit(0);
  `], { cwd: root, env: { ...env, NODE_ENV: "production" } });
  assert.equal(production.stderr.includes("Production accepted"), false);

  await stop(web);
  web = undefined;
  const productionEnv = { ...env, NODE_ENV: "production" };
  const nextBin = path.join(root, "node_modules/next/dist/bin/next");
  await run(process.execPath, [nextBin, "build"], { cwd: appDir, env: productionEnv, timeout: 180000, maxBuffer: 5 * 1024 * 1024 });
  web = spawn(process.execPath, [nextBin, "start", "-H", "127.0.0.1", "-p", String(webPort)], { cwd: appDir, env: productionEnv, stdio: "ignore" });
  ready = false;
  for (let i = 0; i < 100; i++) {
    try { ready = (await fetch(`${origin}/login`)).ok; } catch { /* starting */ }
    if (ready) break;
    await delay(300);
  }
  assert.ok(ready, "Production Next.js did not start");
  assert.doesNotMatch(await (await fetch(`${origin}/login`)).text(), /Login as admin/i);
  const disabled = await fetch(`${origin}/api/demo-login`, {
    method: "POST", headers: { origin, "content-type": "application/json" }, body: '{"role":"admin"}',
  });
  assert.equal(disabled.status, 404);
  for (const account of demoAccounts) {
    const direct = await fetch(`${origin}/api/auth/sign-in/email`, {
      method: "POST", headers: { origin, "content-type": "application/json" },
      body: JSON.stringify({ email: account.email, password: account.password }),
    });
    assert.equal(direct.ok, false, `${account.role} production sign-in must be rejected`);
  }
});
