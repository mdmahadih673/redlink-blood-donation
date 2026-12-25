import test from "node:test";
import assert from "node:assert/strict";

process.env.NODE_ENV = "test";
process.env.BETTER_AUTH_URL = "http://localhost:3000";
process.env.MONGODB_URL ??= "mongodb://127.0.0.1:27017";
process.env.MONGODB_NAME ??= "redlink_funding_stats_test";

const { requireVolunteer } = await import("../src/middleware/auth.middleware.ts");

function invoke(user) {
  const result = { statusCode: 200, body: null, nextCalled: false };
  const req = { user };
  const res = {
    status(statusCode) {
      result.statusCode = statusCode;
      return this;
    },
    json(body) {
      result.body = body;
      return this;
    },
  };
  requireVolunteer(req, res, () => {
    result.nextCalled = true;
  });
  return result;
}

test("volunteer statistics authorization requires a volunteer session", () => {
  assert.equal(invoke(undefined).statusCode, 401);
  assert.equal(invoke({ role: "donor" }).statusCode, 403);
  assert.equal(invoke({ role: "admin" }).statusCode, 403);

  const volunteer = invoke({ role: "volunteer" });
  assert.equal(volunteer.statusCode, 200);
  assert.equal(volunteer.nextCalled, true);
});
