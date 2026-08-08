import test from "node:test";
import assert from "node:assert/strict";
import { calcGuestSegment, calcLoyaltyTier, isCompletedStay, paidAmount } from "../lib/loyalty";

test("loyalty tier uses stays or paid spend thresholds", () => {
  assert.equal(calcLoyaltyTier(1, 100), "Bronze");
  assert.equal(calcLoyaltyTier(2, 100), "Silver");
  assert.equal(calcLoyaltyTier(1, 1_500), "Gold");
  assert.equal(calcLoyaltyTier(10, 0), "Platinum");
});

test("guest segmentation prioritizes new guests and frequent cancelers", () => {
  assert.equal(calcGuestSegment({ totalStays: 1, cancellationRate: 0, openComplaints: 0, lastStayDaysAgo: 5 }), "new_guest");
  assert.equal(calcGuestSegment({ totalStays: 4, cancellationRate: 0.5, openComplaints: 0, lastStayDaysAgo: 50 }), "frequent_canceler");
  assert.equal(calcGuestSegment({ totalStays: 4, cancellationRate: 0, openComplaints: 1, lastStayDaysAgo: 200 }), "at_risk_churn");
});

test("completed stays exclude future, canceled and no-show reservations", () => {
  const now = new Date("2026-08-08T00:00:00Z");
  assert.equal(isCompletedStay({ isCanceled: false, arrivalDate: new Date("2026-01-01"), reservationStatus: "Check-Out" }, now), true);
  assert.equal(isCompletedStay({ isCanceled: false, arrivalDate: new Date("2027-01-01"), reservationStatus: "Confirmed" }, now), false);
  assert.equal(isCompletedStay({ isCanceled: true, arrivalDate: new Date("2026-01-01"), reservationStatus: "Canceled" }, now), false);
  assert.equal(isCompletedStay({ isCanceled: false, arrivalDate: new Date("2026-01-01"), reservationStatus: "No-Show" }, now), false);
});

test("paid spend includes Paid payments only", () => {
  assert.equal(paidAmount({ amount: 250, paymentStatus: "Paid" }), 250);
  assert.equal(paidAmount({ amount: 250, paymentStatus: "Refunded" }), 0);
  assert.equal(paidAmount(null), 0);
});
