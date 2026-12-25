import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildAdminUsersQuery,
  normalizeAdminUserStatus,
} from "../src/lib/admin-user-query.mjs";

test("admin user filter sends all, active, and blocked status values", () => {
  assert.equal(
    buildAdminUsersQuery({ page: 1, limit: 5, search: "", status: "" }).get("status"),
    null,
  );
  assert.equal(
    buildAdminUsersQuery({ page: 1, limit: 5, search: "", status: "active" }).get("status"),
    "active",
  );
  assert.equal(
    buildAdminUsersQuery({ page: 1, limit: 5, search: "", status: "blocked" }).get("status"),
    "blocked",
  );
});

test("invalid URL status values are treated as all users", () => {
  assert.equal(normalizeAdminUserStatus(null), "");
  assert.equal(normalizeAdminUserStatus("all"), "");
  assert.equal(normalizeAdminUserStatus("disabled"), "");
});
