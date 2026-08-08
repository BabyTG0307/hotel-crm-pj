import test from "node:test";
import assert from "node:assert/strict";
import { dateValue, email, integer, text } from "../lib/validation";
import { ValidationError } from "../lib/errors";

test("normalizes valid user input", () => {
  assert.equal(text("  Meridian  ", "name"), "Meridian");
  assert.equal(email(" ADMIN@EXAMPLE.COM "), "admin@example.com");
  assert.equal(integer(3, "count"), 3);
  assert.equal(dateValue("2026-08-08", "arrivalDate").getUTCFullYear(), 2026);
});

test("rejects malformed input", () => {
  assert.throws(() => email("not-an-email"), ValidationError);
  assert.throws(() => integer(-1, "count"), ValidationError);
  assert.throws(() => dateValue("not-a-date", "arrivalDate"), ValidationError);
});
