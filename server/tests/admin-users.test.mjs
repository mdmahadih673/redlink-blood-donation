import assert from "node:assert/strict";
import { test } from "node:test";

process.env.NODE_ENV = "test";
process.env.BETTER_AUTH_URL ??= "http://localhost:3000";
process.env.MONGODB_URL ??= "mongodb://127.0.0.1:27017";
process.env.MONGODB_NAME ??= "redlink_admin_users_test";

const [{ requireAdmin }, { adminUsersQuerySchema, updateUserStatusSchema }] = await Promise.all([
  import("../src/middleware/auth.middleware.ts"),
  import("../src/modules/admin/admin.model.ts"),
]);

function invokeAdminGuard(user) {
  const result = { statusCode: 200, nextCalled: false };
  const req = { user };
  const res = {
    status(statusCode) {
      result.statusCode = statusCode;
      return this;
    },
    json() {
      return this;
    },
  };
  requireAdmin(req, res, () => {
    result.nextCalled = true;
  });
  return result;
}

test("admin user list accepts all, active, and blocked status filters", () => {
  assert.equal(adminUsersQuerySchema.safeParse({}).success, true);
  assert.equal(adminUsersQuerySchema.safeParse({ status: "active" }).success, true);
  assert.equal(adminUsersQuerySchema.safeParse({ status: "blocked" }).success, true);
  assert.equal(adminUsersQuerySchema.safeParse({ status: "disabled" }).success, false);
});

test("block and unblock payloads accept only supported statuses", () => {
  assert.equal(updateUserStatusSchema.safeParse({ status: "blocked" }).success, true);
  assert.equal(updateUserStatusSchema.safeParse({ status: "active" }).success, true);
  assert.equal(updateUserStatusSchema.safeParse({ status: "disabled" }).success, false);
});

test("only admins pass the user-status route authorization guard", () => {
  assert.equal(invokeAdminGuard(undefined).statusCode, 401);
  assert.equal(invokeAdminGuard({ role: "donor" }).statusCode, 403);
  assert.equal(invokeAdminGuard({ role: "volunteer" }).statusCode, 403);
  assert.equal(invokeAdminGuard({ role: "admin" }).nextCalled, true);
});
