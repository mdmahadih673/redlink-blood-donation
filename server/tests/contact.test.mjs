import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import { after, before, test } from "node:test";
import express from "express";

const nativeFetch = globalThis.fetch;
const previousApiKey = process.env.RESEND_API_KEY;
const previousFrom = process.env.CONTACT_FROM_EMAIL;
process.env.RESEND_API_KEY = "re_test_key";
process.env.CONTACT_FROM_EMAIL = "RedLink <onboarding@resend.dev>";

let server;
let apiUrl;
let providerStatus = 200;
let providerMessage = "provider error";
const providerRequests = [];

before(async () => {
  const { contactRouter } = await import("../src/modules/contact/contact.route.ts");
  const app = express();
  app.set("trust proxy", true);
  app.use(express.json());
  app.use("/api/v1/contact", contactRouter);
  server = createServer(app);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  apiUrl = `http://127.0.0.1:${server.address().port}/api/v1/contact`;

  globalThis.fetch = async (url, options) => {
    providerRequests.push({ url: String(url), options });
    return new Response(
      JSON.stringify(
        providerStatus < 300
          ? { id: "email-test-id" }
          : { message: providerMessage },
      ),
      { status: providerStatus, headers: { "content-type": "application/json" } },
    );
  };
});

after(async () => {
  globalThis.fetch = nativeFetch;
  if (previousApiKey === undefined) delete process.env.RESEND_API_KEY;
  else process.env.RESEND_API_KEY = previousApiKey;
  if (previousFrom === undefined) delete process.env.CONTACT_FROM_EMAIL;
  else process.env.CONTACT_FROM_EMAIL = previousFrom;
  if (server?.listening) {
    server.close();
    await once(server, "close");
  }
});

async function submit(ip, body) {
  return nativeFetch(apiUrl, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-forwarded-for": ip,
    },
    body: JSON.stringify(body),
  });
}

const validMessage = {
  name: "Ava Donor",
  email: "ava@example.com",
  message: "Please tell me more about RedLink.",
};

test("rejects invalid input without calling the email provider", async () => {
  const callsBefore = providerRequests.length;
  const response = await submit("198.51.100.10", { ...validMessage, email: "bad" });
  assert.equal(response.status, 400);
  assert.equal(providerRequests.length, callsBefore);
});

test("sends valid messages to RedLink with the submitter as reply-to", async () => {
  const response = await submit("198.51.100.11", validMessage);
  assert.equal(response.status, 200);
  const request = providerRequests.at(-1);
  assert.equal(request.url, "https://api.resend.com/emails");
  assert.equal(request.options.headers.Authorization, "Bearer re_test_key");
  const payload = JSON.parse(request.options.body);
  assert.deepEqual(payload.to, ["mdmahadih673@gmail.com"]);
  assert.equal(payload.from, "RedLink <onboarding@resend.dev>");
  assert.equal(payload.reply_to, validMessage.email);
  assert.match(payload.text, /Ava Donor/);
});

test("returns a clear error when the email provider fails", async () => {
  providerStatus = 503;
  const response = await submit("198.51.100.12", validMessage);
  providerStatus = 200;
  assert.equal(response.status, 502);
  assert.match((await response.json()).message, /couldn’t send your message/i);
});

test("explains the Resend testing-sender recipient restriction", async () => {
  providerStatus = 403;
  providerMessage =
    "You can only send testing emails to your own email address (owner@example.com).";
  const response = await submit("198.51.100.15", validMessage);
  providerStatus = 200;
  providerMessage = "provider error";
  assert.equal(response.status, 502);
  assert.match((await response.json()).message, /Resend’s testing sender only delivers/i);
});

test("returns unavailable when server email configuration is incomplete", async () => {
  const configuredFrom = process.env.CONTACT_FROM_EMAIL;
  delete process.env.CONTACT_FROM_EMAIL;
  const callsBefore = providerRequests.length;
  const response = await submit("198.51.100.14", validMessage);
  process.env.CONTACT_FROM_EMAIL = configuredFrom;
  assert.equal(response.status, 503);
  assert.equal(providerRequests.length, callsBefore);
});

test("limits each client IP to five messages per fifteen minutes", async () => {
  for (let index = 0; index < 5; index += 1) {
    assert.equal((await submit("198.51.100.13", validMessage)).status, 200);
  }
  const response = await submit("198.51.100.13", validMessage);
  assert.equal(response.status, 429);
  assert.ok(Number(response.headers.get("retry-after")) > 0);
});
