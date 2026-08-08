import test from "node:test";
import assert from "node:assert/strict";
import { hasRequiredRole } from "../lib/permissions";

test("RBAC accepts listed roles and rejects unlisted roles", () => {
  assert.equal(hasRequiredRole("admin", ["manager", "admin"]), true);
  assert.equal(hasRequiredRole("manager", ["manager", "admin"]), true);
  assert.equal(hasRequiredRole("front_desk", ["manager", "admin"]), false);
  assert.equal(hasRequiredRole("front_desk"), true);
});
