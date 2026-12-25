import assert from "node:assert/strict";
import { after, test } from "node:test";
import { getGoogleAuthErrorMessage, googleSignInOptions } from "../src/lib/google-oauth.mjs";

process.env.BETTER_AUTH_URL = "http://localhost:3000";
process.env.BETTER_AUTH_SECRET = "test-secret-that-is-long-enough-for-local-tests";
process.env.MONGODB_URL = "mongodb://127.0.0.1:27017";
process.env.MONGODB_NAME = "redlink_test";
process.env.GOOGLE_CLIENT_ID = "redlink-test.apps.googleusercontent.com";
process.env.GOOGLE_CLIENT_SECRET = "redlink-test-secret";

const { auth } = await import("../src/lib/auth.ts");

after(async () => {
  await globalThis.redlinkMongoClient?.close();
});

test("Google sign-in initiation returns a Google authorization URL", async () => {
  const options = googleSignInOptions("login");
  const response = await auth.api.signInSocial({
    body: options,
    headers: new Headers(),
  });

  assert.equal(response.redirect, true);
  const authorizationUrl = new URL(response.url);
  assert.equal(authorizationUrl.hostname, "accounts.google.com");
  assert.equal(
    authorizationUrl.searchParams.get("redirect_uri"),
    "http://localhost:3000/api/auth/callback/google",
  );
  assert.equal(options.callbackURL, "/dashboard");
  assert.equal(options.errorCallbackURL, "/login");
});

test("signup Google sign-in uses the dashboard and signup error destination", () => {
  assert.deepEqual(googleSignInOptions("signup"), {
    provider: "google",
    callbackURL: "/dashboard",
    newUserCallbackURL: "/dashboard",
    errorCallbackURL: "/register",
  });
});

test("Google callback errors are shown safely without exposing provider details", () => {
  assert.equal(getGoogleAuthErrorMessage(""), null);
  assert.equal(
    getGoogleAuthErrorMessage("?error=access_denied"),
    "Google sign-in was cancelled. Please try again.",
  );
  assert.equal(
    getGoogleAuthErrorMessage("?error=server_error&error_description=private"),
    "Google sign-in failed. Please try again or use email and password.",
  );
});

test("Google users receive donor and active defaults; email/password and blocked-user hooks remain enabled", () => {
  const fields = auth.options.user.additionalFields;
  assert.equal(fields.role.defaultValue, "donor");
  assert.equal(fields.status.defaultValue, "active");
  assert.equal(fields.bloodGroup.defaultValue, "");
  assert.equal(fields.district.defaultValue, "");
  assert.equal(fields.upazila.defaultValue, "");
  assert.equal(auth.options.emailAndPassword.enabled, true);
  assert.equal(auth.options.account.accountLinking.requireLocalEmailVerified, true);
  assert.equal(typeof auth.options.databaseHooks.session.create.before, "function");
});
