import test from "node:test";
import assert from "node:assert/strict";

process.env.NODE_ENV = "test";
process.env.BETTER_AUTH_URL = "http://localhost:3000";
process.env.MONGODB_URL ??= "mongodb://127.0.0.1:27017";
process.env.MONGODB_NAME ??= "redlink_admin_trends_test";

const {
  adminRequestTrendQuerySchema,
  buildAdminRequestTrendPoints,
  getAdminRequestTrendWindow,
} = await import("../src/modules/admin/admin.model.ts");
const { requireAdmin } = await import("../src/middleware/auth.middleware.ts");

const now = new Date("2025-01-01T12:00:00.000Z");

test("request trend periods accept only daily, weekly and monthly", () => {
  for (const period of ["daily", "weekly", "monthly"]) {
    assert.equal(adminRequestTrendQuerySchema.safeParse({ period }).success, true);
  }
  assert.equal(adminRequestTrendQuerySchema.safeParse({ period: "yearly" }).success, false);
});

test("daily trend returns 14 UTC dates and zero-fills empty days", () => {
  const window = getAdminRequestTrendWindow("daily", now);
  assert.equal(window.bucketCount, 14);
  assert.equal(window.start.toISOString(), "2024-12-19T00:00:00.000Z");
  assert.equal(window.end.toISOString(), "2025-01-02T00:00:00.000Z");

  const points = buildAdminRequestTrendPoints(
    "daily",
    [{ date: new Date("2024-12-31T00:00:00.000Z"), count: 3 }],
    now,
  );
  assert.equal(points.length, 14);
  assert.equal(points.find((point) => point.date === "2024-12-31")?.count, 3);
  assert.equal(points.find((point) => point.date === "2025-01-01")?.count, 0);
});

test("weekly trend starts on Monday and monthly trend spans 12 calendar months", () => {
  const weekly = getAdminRequestTrendWindow("weekly", now);
  assert.equal(weekly.bucketCount, 12);
  assert.equal(weekly.start.toISOString(), "2024-10-14T00:00:00.000Z");
  assert.equal(weekly.end.toISOString(), "2025-01-06T00:00:00.000Z");

  const monthly = getAdminRequestTrendWindow("monthly", now);
  assert.equal(monthly.bucketCount, 12);
  assert.equal(monthly.start.toISOString(), "2024-02-01T00:00:00.000Z");
  assert.equal(monthly.end.toISOString(), "2025-02-01T00:00:00.000Z");
});

function checkAdminAccess(user) {
  const result = { status: 200, nextCalled: false };
  const request = { user };
  const response = {
    status(status) {
      result.status = status;
      return this;
    },
    json() {
      return this;
    },
  };
  requireAdmin(request, response, () => {
    result.nextCalled = true;
  });
  return result;
}

test("admin stats authorization rejects unauthenticated and non-admin users", () => {
  assert.equal(checkAdminAccess(undefined).status, 401);
  assert.equal(checkAdminAccess({ role: "donor" }).status, 403);
  assert.equal(checkAdminAccess({ role: "volunteer" }).status, 403);
  assert.equal(checkAdminAccess({ role: "admin" }).nextCalled, true);
});
