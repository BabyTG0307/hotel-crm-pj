import test from "node:test";
import assert from "node:assert/strict";
import { assertStrongPassword } from "../lib/security";
import { ValidationError } from "../lib/errors";

test("password policy requires length and character classes", () => {
  assert.equal(assertStrongPassword("Strong-Pass-2026!"), "Strong-Pass-2026!");
  assert.throws(() => assertStrongPassword("short"), ValidationError);
  assert.throws(() => assertStrongPassword("onlylowercase123"), ValidationError);
  assert.throws(() => assertStrongPassword("NO-SPECIAL-1234"), ValidationError);
});
