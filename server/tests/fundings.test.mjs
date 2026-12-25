import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { MongoClient, ObjectId } from "mongodb";

// Set MONGOD_BINARY to a local mongod executable. This test uses only a
// temporary database and intercepts Stripe HTTP requests locally.
async function listen(server) {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return server.address().port;
}
async function unusedPort() {
  const server = net.createServer();
  const port = await listen(server);
  await new Promise((resolve) => server.close(resolve));
  return port;
}
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const close = (server) => new Promise((resolve) => server.close(resolve));

test(
  "funding checkout and signed webhook lifecycle",
  { timeout: 90000 },
  async (t) => {
    const binary = process.env.MONGOD_BINARY;
    assert.ok(binary, "Set MONGOD_BINARY to the local mongod executable");
    const dir = await mkdtemp(path.join(os.tmpdir(), "redlink-funding-test-"));
    const servers = [];
    let mongod;
    let mongo;
    const originalRequest = https.request;
    t.after(async () => {
      https.request = originalRequest;
      await Promise.all(servers.map(close));
      await mongo?.close();
      if (mongod && mongod.exitCode === null) {
        const exited = once(mongod, "exit");
        mongod.kill();
        await exited;
      }
      if (
        path.dirname(dir) === os.tmpdir() &&
        path.basename(dir).startsWith("redlink-funding-test-")
      ) {
        await rm(dir, {
          recursive: true,
          force: true,
          maxRetries: 10,
          retryDelay: 200,
        });
      }
    });
    const mongoPort = await unusedPort();
    mongod = spawn(
      binary,
      [
        "--dbpath",
        dir,
        "--port",
        String(mongoPort),
        "--bind_ip",
        "127.0.0.1",
        "--replSet",
        "rs0",
        "--quiet",
      ],
      { stdio: "ignore" },
    );
    let launchError;
    mongod.on("error", (error) => {
      launchError = error;
    });
    const uri = `mongodb://127.0.0.1:${mongoPort}/?directConnection=true`;
    for (let i = 0; i < 100; i++) {
      if (launchError) throw launchError;
      try {
        mongo = new MongoClient(uri, { serverSelectionTimeoutMS: 500 });
        await mongo.connect();
        break;
      } catch {
        await mongo?.close();
        await delay(100);
      }
    }
    assert.ok(mongo);
    await mongo.db("admin").command({
      replSetInitiate: {
        _id: "rs0",
        members: [{ _id: 0, host: `127.0.0.1:${mongoPort}` }],
      },
    });
    for (let i = 0; i < 100; i++) {
      if ((await mongo.db("admin").command({ hello: 1 })).isWritablePrimary)
        break;
      await delay(100);
    }

    let auth;
    const authServer = http.createServer(async (req, res) => {
      try {
        const chunks = [];
        for await (const chunk of req) chunks.push(chunk);
        const body = Buffer.concat(chunks);
        const request = new Request(
          `http://127.0.0.1:${authServer.address().port}${req.url}`,
          {
            method: req.method,
            headers: req.headers,
            ...(body.length ? { body } : {}),
          },
        );
        const response = await auth.handler(request);
        res.statusCode = response.status;
        response.headers.forEach((value, key) => {
          if (key !== "set-cookie") res.setHeader(key, value);
        });
        const cookies = response.headers.getSetCookie();
        if (cookies.length) res.setHeader("set-cookie", cookies);
        res.end(Buffer.from(await response.arrayBuffer()));
      } catch {
        res.writeHead(500).end();
      }
    });
    servers.push(authServer);
    const authPort = await listen(authServer);
    const authUrl = `http://127.0.0.1:${authPort}`;
    Object.assign(process.env, {
      NODE_ENV: "test",
      MONGODB_URL: uri,
      MONGODB_NAME: "redlink_funding_test",
      BETTER_AUTH_URL: authUrl,
      BETTER_AUTH_SECRET: "isolated-test-secret-32-characters-long",
      NEXT_AUTH_URL: authUrl,
      CLIENT_ORIGIN: "http://localhost:3000",
      STRIPE_SECRET_KEY: "sk_test_local_mock",
      STRIPE_WEBHOOK_SECRET: "whsec_local_mock",
    });
    ({ auth } = await import("../../client/src/lib/auth.ts"));

    const sessions = new Map();
    let creations = 0;
    const stripeServer = http.createServer(async (req, res) => {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const key = req.headers["idempotency-key"];
      res.setHeader("content-type", "application/json");
      if (req.method === "POST" && req.url === "/v1/checkout/sessions") {
        const params = new URLSearchParams(Buffer.concat(chunks).toString());
        assert.equal(params.get("mode"), "payment");
        assert.equal(params.get("success_url"), "http://localhost:3000/funding/success?session_id={CHECKOUT_SESSION_ID}");
        assert.equal(params.get("metadata[purpose]"), "Emergency Blood Support");
        assert.equal(params.get("payment_intent_data[metadata][purpose]"), "Emergency Blood Support");
        assert.ok(key);
        if (!sessions.has(key)) {
          creations++;
          const id = `cs_test_local_session_${creations}`;
          sessions.set(key, {
            id,
            object: "checkout.session",
            status: "open",
            url: "https://checkout.stripe.com/c/pay/local",
            payment_intent: null,
            metadata: {
              redlinkFunding: params.get("metadata[redlinkFunding]"),
              paymentId: params.get("metadata[paymentId]"),
              userId: params.get("metadata[userId]"),
              purpose: params.get("metadata[purpose]"),
            },
          });
        }
        res.end(JSON.stringify(sessions.get(key)));
        return;
      }
      const paymentIntent = new URL(req.url, "http://localhost").pathname.match(/^\/v1\/payment_intents\/(.+)$/);
      if (req.method === "GET" && paymentIntent) {
        res.end(JSON.stringify({
          id: paymentIntent[1], object: "payment_intent", status: "succeeded",
          amount: 2500, amount_received: 2500, currency: "usd",
          payment_method: { id: "pm_local_card", object: "payment_method", type: "card", card: { brand: "visa", last4: "4242" } },
        }));
        return;
      }
      const session = [...sessions.values()].find(
        (item) => new URL(req.url, "http://localhost").pathname === `/v1/checkout/sessions/${item.id}`,
      );
      res
        .writeHead(session ? 200 : 404)
        .end(JSON.stringify(session ?? { error: { message: "Not found" } }));
    });
    servers.push(stripeServer);
    const stripePort = await listen(stripeServer);
    https.request = function (options, callback) {
      if (options.host === "api.stripe.com") {
        return http.request(
          { ...options, host: "127.0.0.1", port: stripePort, agent: undefined },
          callback,
        );
      }
      return originalRequest.call(https, options, callback);
    };

    const { default: app } = await import("../src/app.ts");
    const apiServer = http.createServer(app);
    servers.push(apiServer);
    const apiPort = await listen(apiServer);
    const api = `http://127.0.0.1:${apiPort}/api/v1`;
    const accessTokens = new Map();
    async function signup(email) {
      const response = await fetch(`${authUrl}/api/auth/sign-up/email`, {
        method: "POST",
        headers: { "content-type": "application/json", origin: authUrl },
        body: JSON.stringify({
          name: "Test Donor",
          email,
          password: "local-test-password",
          bloodGroup: "B-",
          district: "Rangpur",
          upazila: "Mithapukur",
        }),
      });
      const body = await response.json();
      assert.equal(response.status, 200, JSON.stringify(body));
      // A response can set the same cookie twice. Browsers retain the last value.
      const cookieJar = new Map(
        response.headers.getSetCookie().map((v) => {
          const pair = v.split(";")[0];
          return [pair.slice(0, pair.indexOf("=")), pair];
        }),
      );
      const cookie = [...cookieJar.values()].join("; ");
      const session = await fetch(`${authUrl}/api/auth/get-session`, {
        headers: { cookie },
      });
      const sessionBody = await session.json();
      assert.equal(
        sessionBody?.user?.id,
        body.user.id,
        `Session not found: HTTP ${session.status}, cookies ${response.headers
          .getSetCookie()
          .map((v) => v.split("=")[0])
          .join(",")}, token present ${!!body.token}`,
      );
      const accessResponse = await fetch(`${authUrl}/api/auth/token`, {
        headers: { cookie },
      });
      const accessBody = await accessResponse.json();
      assert.equal(accessResponse.status, 200, JSON.stringify(accessBody));
      assert.ok(accessBody.token);
      accessTokens.set(cookie, accessBody.token);
      return { id: body.user.id, cookie };
    }
    async function call(
      route,
      { cookie, body, method = "GET", headers = {} } = {},
    ) {
      return fetch(`${api}${route}`, {
        method,
        headers: {
          ...(cookie
            ? {
                cookie,
                authorization: `Bearer ${accessTokens.get(cookie)}`,
              }
            : {}),
          ...(body ? { "content-type": "application/json" } : {}),
          ...headers,
        },
        ...(body
          ? { body: typeof body === "string" ? body : JSON.stringify(body) }
          : {}),
      });
    }
    assert.equal(
      (
        await call("/fundings/create-checkout-session", {
          method: "POST",
          body: {},
        })
      ).status,
      401,
    );
    assert.equal((await call("/fundings/leaderboard")).status, 401);
    const donor = await signup("funding-donor@example.test");
    const other = await signup("funding-other@example.test");
    const outsider = await signup("funding-outsider@example.test");
    const db = mongo.db("redlink_funding_test");
    const users = db.collection("users");
    await users.updateOne(
      { $or: [{ id: donor.id }, { _id: new ObjectId(donor.id) }] },
      { $set: { name: "Directory Donor", role: "donor", status: "active", bloodGroup: "B-", district: "Rangpur", upazila: "Mithapukur", donationAvailability: true } },
    );
    await users.insertMany(Array.from({ length: 11 }, (_, index) => ({
      _id: new ObjectId(),
      id: `directory-donor-${index}`,
      name: `Directory Donor ${String(index + 1).padStart(2, "0")}`,
      email: `directory-${index}@example.test`,
      role: "donor",
      status: "active",
      image: null,
      bloodGroup: index % 2 ? "B-" : "A+",
      district: "Rangpur",
      upazila: "Mithapukur",
      donationAvailability: index % 2 === 0,
      medicalHistory: "private test data",
      emergencyContact: "private test data",
      createdAt: new Date(),
      updatedAt: new Date(),
    })));
    await users.insertOne({
      _id: new ObjectId(), id: "directory-volunteer", name: "Directory Volunteer",
      email: "volunteer@example.test", role: "volunteer", status: "active",
      bloodGroup: "A+", district: "Rangpur", upazila: "Mithapukur",
      donationAvailability: true, createdAt: new Date(), updatedAt: new Date(),
    });
    await users.insertOne({
      _id: new ObjectId(), id: "directory-blocked-donor", name: "Blocked Donor",
      email: "blocked@example.test", role: "donor", status: "blocked",
      bloodGroup: "A+", district: "Rangpur", upazila: "Mithapukur",
      donationAvailability: true, createdAt: new Date(), updatedAt: new Date(),
    });
    const directoryPage = await (await call("/users/search?page=1&limit=10")).json();
    assert.equal(directoryPage.pagination.total, 14);
    assert.equal(directoryPage.donors.length, 10);
    assert.equal(directoryPage.pagination.totalPages, 2);
    assert.equal(directoryPage.donors.some((user) => "email" in user || "medicalHistory" in user || "emergencyContact" in user), false);
    assert.ok(directoryPage.donors[0].id);
    const directoryPageTwo = await (await call("/users/search?page=2&limit=10")).json();
    assert.equal(directoryPageTwo.donors.length, 4);
    assert.equal(directoryPage.donors.some((user) => user.donationAvailability === false), true);
    assert.equal((await (await call("/users/search?search=Directory%20Donor%2007")).json()).pagination.total, 1);
    assert.equal((await (await call("/users/search?bloodGroup=A%2B")).json()).pagination.total, 6);
    assert.equal((await (await call("/users/search?search=no-such-donor")).json()).donors.length, 0);
    assert.equal((await call("/messages/conversations")).status, 401);
    assert.equal((await call("/messages/conversations", { cookie: donor.cookie, method: "POST", body: { recipientId: donor.id } })).status, 400);
    const opened = await call("/messages/conversations", { cookie: donor.cookie, method: "POST", body: { recipientId: other.id } });
    assert.equal(opened.status, 201);
    const conversation = await opened.json();
    const repeated = await call("/messages/conversations", { cookie: donor.cookie, method: "POST", body: { recipientId: other.id } });
    assert.equal((await repeated.json()).id, conversation.id);
    assert.equal((await call(`/messages/conversations/${conversation.id}/messages`, { cookie: outsider.cookie })).status, 404);
    assert.equal((await call(`/messages/conversations/${conversation.id}/messages`, { cookie: donor.cookie, method: "POST", body: { text: "   " } })).status, 400);
    const sent = await call(`/messages/conversations/${conversation.id}/messages`, { cookie: donor.cookie, method: "POST", body: { text: "Hello, I can help." } });
    assert.equal(sent.status, 201);
    assert.ok((await sent.json()).createdAt);
    const history = await (await call(`/messages/conversations/${conversation.id}/messages`, { cookie: other.cookie })).json();
    assert.equal(history.messages.length, 1);
    assert.equal(history.messages[0].senderId, donor.id);
    assert.equal((await call(`/messages/conversations/${conversation.id}/report`, { cookie: other.cookie, method: "POST", body: { reason: "Inappropriate message" } })).status, 201);
    assert.equal((await call(`/messages/conversations/${conversation.id}/block`, { cookie: donor.cookie, method: "POST" })).status, 200);
    assert.equal((await call(`/messages/conversations/${conversation.id}/messages`, { cookie: other.cookie, method: "POST", body: { text: "Reply" } })).status, 403);
    assert.equal((await call(`/messages/conversations/${conversation.id}/block`, { cookie: donor.cookie, method: "DELETE" })).status, 200);
    assert.equal((await call(`/messages/conversations/${conversation.id}/messages`, { cookie: other.cookie, method: "POST", body: { text: "Reply" } })).status, 201);
    for (let index = 0; index < 9; index++) {
      assert.equal((await call(`/messages/conversations/${conversation.id}/messages`, { cookie: other.cookie, method: "POST", body: { text: `Reply ${index}` } })).status, 201);
    }
    assert.equal((await call(`/messages/conversations/${conversation.id}/messages`, { cookie: other.cookie, method: "POST", body: { text: "Too many messages" } })).status, 429);
    // Reuse the indexes described in the existing database design.
    await db
      .collection("payments")
      .createIndex({ providerSessionId: 1 }, { unique: true });
    await db
      .collection("payments")
      .createIndex(
        { providerPaymentIntentId: 1 },
        { unique: true, sparse: true },
      );
    await db
      .collection("fundings")
      .createIndex({ stripePaymentId: 1 }, { unique: true, sparse: true });
    const input = { amount: 2500, currency: "usd", requestId: randomUUID(), purpose: "Emergency Blood Support" };
    assert.equal(
      (
        await call("/fundings/create-checkout-session", {
          cookie: donor.cookie,
          method: "POST",
          body: { ...input, amount: -1 },
        })
      ).status,
      400,
    );
    for (let i = 0; i < 2; i++) {
      const response = await call("/fundings/create-checkout-session", {
        cookie: donor.cookie,
        method: "POST",
        body: input,
      });
      assert.equal(response.status, 200, await response.text());
    }
    assert.equal(creations, 1);
    assert.equal((await db.collection("payments").findOne({ requestId: input.requestId })).purpose, input.purpose);
    assert.equal(
      (
        await call("/fundings/create-checkout-session", {
          cookie: donor.cookie,
          method: "POST",
          body: { ...input, amount: 3000 },
        })
      ).status,
      409,
    );
    assert.equal(
      (
        await call("/fundings/create-checkout-session", {
          cookie: donor.cookie,
          method: "POST",
          body: { ...input, purpose: "Patient Assistance" },
        })
      ).status,
      409,
    );
    const payment = await db
      .collection("payments")
      .findOne({ requestId: input.requestId });
    assert.ok(payment?.providerSessionId);
    const checkoutPath = `/fundings/checkout/${payment.providerSessionId}`;
    assert.equal((await call(checkoutPath)).status, 401);
    assert.equal((await call("/fundings/checkout/invalid", { cookie: donor.cookie })).status, 400);
    const pending = await (await call(checkoutPath, { cookie: donor.cookie })).json();
    assert.equal(pending.status, "pending");
    assert.equal(pending.amount, 2500);
    assert.equal(pending.currency, "usd");
    assert.ok(pending.reference);
    assert.ok(pending.paymentDate);
    assert.equal(
      (
        await call(`/fundings/checkout/${payment.providerSessionId}`, {
          cookie: other.cookie,
        })
      ).status,
      404,
    );
    assert.equal(
      (await call("/admin/payments", { cookie: donor.cookie })).status,
      403,
    );
    assert.equal((await call("/admin/payments")).status, 401);
    assert.equal((await call(`/admin/payments/${payment._id}`)).status, 401);
    assert.equal(
      (await call(`/admin/payments/${payment._id}`, { cookie: donor.cookie })).status,
      403,
    );

    async function deliver(type, object, valid = true) {
      const payload = JSON.stringify({
        id: `evt_${randomUUID()}`,
        object: "event",
        type,
        created: Math.floor(Date.now() / 1000),
        data: {
          object,
        },
      });
      const timestamp = Math.floor(Date.now() / 1000);
      const signature = createHmac("sha256", valid ? "whsec_local_mock" : "wrong")
        .update(`${timestamp}.${payload}`).digest("hex");
      return call("/fundings/webhook", {
        method: "POST", body: payload, headers: { "stripe-signature": `t=${timestamp},v1=${signature}` },
      });
    }
    async function webhook(type, overrides = {}, valid = true) {
      return deliver(type, {
            id: "pi_local_success",
            object: "payment_intent",
            amount: 2500,
            amount_received: 2500,
            currency: "usd",
            status: "succeeded",
            metadata: {
              redlinkFunding: "v1",
              paymentId: String(payment._id),
              userId: donor.id,
              purpose: payment.purpose,
            },
            ...overrides,
      }, valid);
    }
    assert.equal(
      (await webhook("payment_intent.succeeded", {}, false)).status,
      400,
    );
    assert.equal(
      (await webhook("payment_intent.succeeded", { amount: 9999 })).status,
      400,
    );
    assert.equal(
      (await webhook("payment_intent.succeeded", { amount_received: 1 }))
        .status,
      400,
    );
    assert.equal(
      (
        await webhook("payment_intent.payment_failed", {
          status: "requires_payment_method",
          amount_received: 0,
        })
      ).status,
      200,
    );
    assert.equal(
      (await db.collection("payments").findOne({ _id: payment._id })).status,
      "failed",
    );
    const failed = await (await call(checkoutPath, { cookie: donor.cookie })).json();
    assert.equal(failed.status, "failed");
    const checkout = {
      id: payment.providerSessionId, object: "checkout.session", mode: "payment", status: "complete",
      payment_status: "paid", amount_total: 2500, currency: "usd", payment_intent: "pi_local_success",
      metadata: { redlinkFunding: "v1", paymentId: String(payment._id), userId: donor.id, purpose: payment.purpose },
    };
    assert.equal((await deliver("checkout.session.completed", checkout, false)).status, 400);
    assert.equal((await deliver("checkout.session.completed", { ...checkout, amount_total: 1 })).status, 400);
    const results = await Promise.all([
      webhook("payment_intent.succeeded"),
      deliver("checkout.session.completed", checkout),
      deliver("checkout.session.completed", checkout),
    ]);
    assert.deepEqual(
      results.map((r) => r.status),
      [200, 200, 200],
    );
    assert.equal(await db.collection("fundings").countDocuments(), 1);
    assert.equal((await db.collection("fundings").findOne({ stripePaymentId: "pi_local_success" })).purpose, input.purpose);
    const leaderboardResponse = await call("/fundings/leaderboard", { cookie: donor.cookie });
    assert.equal(leaderboardResponse.status, 200);
    assert.deepEqual(await leaderboardResponse.json(), {
      leaders: [{ rank: 1, userName: "Directory Donor", totalAmount: 2500, donationCount: 1 }],
    });
    assert.equal(
      (
        await webhook("payment_intent.payment_failed", {
          status: "requires_payment_method",
        })
      ).status,
      200,
    );
    const status = await call(
      `/fundings/checkout/${payment.providerSessionId}`,
      { cookie: donor.cookie },
    );
    const confirmed = await status.json();
    assert.equal(confirmed.status, "succeeded");
    assert.equal(confirmed.reference, "pi_local_success");
    assert.equal(confirmed.amount, 2500);
    assert.ok(confirmed.paymentDate);
    const list = await call("/fundings?page=1&limit=10", {
      cookie: donor.cookie,
    });
    assert.equal((await list.json()).pagination.total, 1);
    const mine = await (await call("/fundings?mine=true", { cookie: donor.cookie })).json();
    const otherMine = await (await call("/fundings?mine=true", { cookie: other.cookie })).json();
    assert.equal(mine.pagination.total, 1);
    assert.equal(otherMine.pagination.total, 0);
    const completedPayment = await db.collection("payments").findOne({ _id: payment._id });
    const fundingId = String(completedPayment.fundingId);
    const ownDetails = await call(`/fundings/mine/${fundingId}`, { cookie: donor.cookie });
    assert.equal(ownDetails.status, 200);
    const ownDetailsBody = await ownDetails.json();
    assert.equal(ownDetailsBody.id, fundingId);
    assert.equal(ownDetailsBody.amount, 2500);
    assert.equal(ownDetailsBody.currency, "usd");
    assert.equal(ownDetailsBody.paymentStatus, "succeeded");
    assert.equal(ownDetailsBody.paymentProvider, "stripe");
    assert.equal(ownDetailsBody.transactionReference, "pi_local_success");
    assert.equal(ownDetailsBody.purpose, input.purpose);
    assert.equal((await call(`/fundings/mine/${fundingId}`)).status, 401);
    assert.equal((await call(`/fundings/mine/${fundingId}`, { cookie: other.cookie })).status, 404);
    assert.equal((await call("/fundings/mine/not-an-object-id", { cookie: donor.cookie })).status, 400);
    await db
      .collection("users")
      .updateOne({ _id: payment.userId }, { $set: { role: "admin" } });
    const admin = await call("/admin/payments", { cookie: donor.cookie });
    assert.equal(admin.status, 200);
    const adminList = await admin.json();
    assert.equal(adminList.payments[0].status, "succeeded");
    assert.equal(adminList.pagination.total, 1);
    assert.equal(
      (
        await call("/admin/payments?search=pi_local_success&status=succeeded&page=1&limit=1", {
          cookie: donor.cookie,
        })
      ).status,
      200,
    );
    assert.equal((await call("/admin/payments?page=0", { cookie: donor.cookie })).status, 400);
    assert.equal((await call("/admin/payments/not-an-object-id", { cookie: donor.cookie })).status, 400);
    const detailResponse = await call(`/admin/payments/${payment._id}`, { cookie: donor.cookie });
    assert.equal(detailResponse.status, 200);
    const detail = await detailResponse.json();
    assert.equal(detail.id, String(payment._id));
    assert.equal(detail.status, "succeeded");
    assert.equal(detail.user.email, "funding-donor@example.test");
    assert.equal(detail.providerPaymentIntentId, "pi_local_success");
    assert.equal(detail.providerSessionId, payment.providerSessionId);
    assert.equal(detail.paymentMethod, "Visa ending in 4242");
    assert.equal(detail.funding.id, String(completedPayment.fundingId));
    assert.equal(detail.funding.amount, 2500);
    assert.equal(detail.funding.currency, "usd");
    assert.equal(detail.funding.purpose, input.purpose);
    assert.equal("clientSecret" in detail, false);
    assert.equal("paymentMethodDetails" in detail, false);
    const oldPaymentId = new ObjectId();
    await db.collection("payments").insertOne({
      _id: oldPaymentId, userId: payment.userId, userName: "Test Donor",
      requestId: randomUUID(), amount: 1000, currency: "usd", provider: "stripe",
      providerSessionId: "cs_test_old_record", status: "pending",
      createdAt: new Date(), updatedAt: new Date(),
    });
    const oldDetails = await call(`/admin/payments/${oldPaymentId}`, { cookie: donor.cookie });
    assert.equal(oldDetails.status, 200);
    assert.equal((await oldDetails.json()).paymentMethod, null);
    assert.equal(
      (
        await call("/admin/payments", {
          cookie: donor.cookie,
          method: "POST",
          body: {},
        })
      ).status,
      404,
    );

    // A paid Stripe session can recover a missed webhook for its owner.
    const recoveryId = randomUUID();
    const recovery = await call("/fundings/create-checkout-session", {
      cookie: donor.cookie, method: "POST", body: { ...input, requestId: recoveryId },
    });
    assert.equal(recovery.status, 200);
    const missed = await db.collection("payments").findOne({ requestId: recoveryId });
    const stripeSession = [...sessions.values()].find((s) => s.id === missed.providerSessionId);
    const metadata = { redlinkFunding: "v1", paymentId: String(missed._id), userId: donor.id, purpose: missed.purpose };
    Object.assign(stripeSession, {
      mode: "payment", status: "complete", payment_status: "paid", amount_total: 2500, currency: "usd", metadata,
      payment_intent: { id: "pi_recovered", status: "succeeded", amount_received: 2500, metadata },
    });
    const recoveryPath = `/fundings/checkout/${missed.providerSessionId}`;
    assert.equal((await call(recoveryPath, { cookie: other.cookie })).status, 404);
    assert.equal((await db.collection("payments").findOne({ _id: missed._id })).status, "pending");
    assert.equal((await (await call(recoveryPath, { cookie: donor.cookie })).json()).status, "succeeded");
    assert.equal((await (await call(recoveryPath, { cookie: donor.cookie })).json()).status, "succeeded");
    assert.equal(await db.collection("fundings").countDocuments({ stripePaymentId: "pi_recovered" }), 1);
  },
);
