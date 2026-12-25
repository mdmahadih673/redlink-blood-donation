import assert from "node:assert/strict";
import { test } from "node:test";
import {
  getDashboardProfileDestination,
  shouldHidePublicNavbar,
} from "../src/lib/dashboard-routing.mjs";

test("profile routes are selected for each authenticated role", () => {
  assert.equal(getDashboardProfileDestination("donor"), "/profile");
  assert.equal(getDashboardProfileDestination("volunteer"), "/profile");
  assert.equal(getDashboardProfileDestination("admin"), "/admin/profile");
});

test("unauthenticated and unsupported roles go to sign-in", () => {
  assert.equal(getDashboardProfileDestination(undefined), "/login");
  assert.equal(getDashboardProfileDestination("unknown"), "/login");
});

test("the public navbar is hidden on dashboard and profile routes", () => {
  for (const pathname of [
    "/dashboard",
    "/dashboard/profile",
    "/dashboard/messages",
    "/admin/dashboard",
    "/admin/profile",
    "/profile",
  ]) {
    assert.equal(shouldHidePublicNavbar(pathname), true, pathname);
  }

  assert.equal(shouldHidePublicNavbar("/search"), false);
  assert.equal(shouldHidePublicNavbar("/donation-requests"), false);
});
