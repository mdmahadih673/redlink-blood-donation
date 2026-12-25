import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import { after, before, test } from "node:test";
import express from "express";
import {
  createRemoteJWKSet,
  exportJWK,
  generateKeyPair,
  SignJWT,
} from "jose";

process.env.MONGODB_URL ??= "mongodb://127.0.0.1:27017";
process.env.MONGODB_NAME ??= "redlink_auth_test";

const issuer = "https://redlink-auth.test";
const user = { id: "user-123", role: "donor", status: "active" };
let privateKey;
let wrongPrivateKey;
let keyId;
let apiServer;
let jwksServer;
let apiUrl;
let verifier;

before(async () => {
  const middleware = await import("../src/middleware/auth.middleware.ts");
  const keys = await generateKeyPair("EdDSA");
  const wrongKeys = await generateKeyPair("EdDSA");
  privateKey = keys.privateKey;
  wrongPrivateKey = wrongKeys.privateKey;
  keyId = "redlink-test-key";
  const publicJwk = await exportJWK(keys.publicKey);
  const jwksBody = JSON.stringify({
    keys: [{ ...publicJwk, kid: keyId, alg: "EdDSA", use: "sig" }],
  });
  jwksServer = createServer((_req, res) => {
    res.writeHead(200, {
      "content-type": "application/json",
      "cache-control": "public, max-age=300",
    });
    res.end(jwksBody);
  });
  jwksServer.listen(0, "127.0.0.1");
  await once(jwksServer, "listening");
  const jwksAddress = jwksServer.address();
  const jwksUrl = new URL(`http://127.0.0.1:${jwksAddress.port}/api/auth/jwks`);
  verifier = middleware.createAccessTokenVerifier(
    createRemoteJWKSet(jwksUrl),
    issuer,
  );

  const app = express();
  app.get(
    "/protected",
    middleware.createRequireAuth(verifier, async (id) => id === user.id ? user : null),
    (req, res) => res.json({ userId: req.user.id, role: req.user.role }),
  );
  apiServer = app.listen(0, "127.0.0.1");
  await once(apiServer, "listening");
  const apiAddress = apiServer.address();
  apiUrl = `http://127.0.0.1:${apiAddress.port}/protected`;
});

after(async () => {
  for (const server of [apiServer, jwksServer]) {
    if (server?.listening) {
      server.close();
      await once(server, "close");
    }
  }
});

async function tokenWith(
  key,
  expiration = Math.floor(Date.now() / 1000) + 300,
  tokenIssuer = issuer,
  audience = issuer,
) {
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({ role: "donor" })
    .setProtectedHeader({ alg: "EdDSA", kid: keyId })
    .setIssuer(tokenIssuer)
    .setAudience(audience)
    .setSubject(user.id)
    .setIssuedAt(now)
    .setExpirationTime(expiration)
    .sign(key);
}

test("rejects a missing Bearer token even when a session cookie is present", async () => {
  const response = await fetch(apiUrl, {
    headers: { cookie: "better-auth.session_token=legacy-session" },
  });
  assert.equal(response.status, 401);
});

test("rejects an invalid JWT signature", async () => {
  const token = await tokenWith(wrongPrivateKey);
  const response = await fetch(apiUrl, {
    headers: { authorization: `Bearer ${token}` },
  });
  assert.equal(response.status, 401);
});

test("rejects an expired JWT", async () => {
  const token = await tokenWith(privateKey, Math.floor(Date.now() / 1000) - 60);
  const response = await fetch(apiUrl, {
    headers: { authorization: `Bearer ${token}` },
  });
  assert.equal(response.status, 401);
});

test("rejects JWTs with an untrusted issuer or audience", async () => {
  for (const token of [
    await tokenWith(privateKey, undefined, "https://untrusted.test"),
    await tokenWith(privateKey, undefined, issuer, "https://untrusted.test"),
  ]) {
    const response = await fetch(apiUrl, {
      headers: { authorization: `Bearer ${token}` },
    });
    assert.equal(response.status, 401);
  }
});

test("accepts a valid JWT verified against the remote JWKS", async () => {
  const token = await tokenWith(privateKey);
  const response = await fetch(apiUrl, {
    headers: { authorization: `Bearer ${token}` },
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { userId: user.id, role: user.role });
});
