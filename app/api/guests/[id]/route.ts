import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { calcLoyaltyTier, calcGuestSegment, TIER_PERKS, SEGMENT_LABELS, isCompletedStay, paidAmount } from "@/lib/loyalty";
import { apiError, parseId, requireApiSession } from "@/lib/api";
import * as validate from "@/lib/validation";
import { writeAudit } from "@/lib/audit";

// GET /api/guests/:id — full 360 view of one guest
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;
  try {
  const { id: idParam } = await params;
  const id = parseId(idParam);
  const guest = await prisma.guest.findUnique({
    where: { id },
    include: {
      bookings: {
        include: { hotel: true, roomType: true, payment: true },
        orderBy: { arrivalDate: "desc" },
      },
      interactions: {
        orderBy: { reportedAt: "desc" },
      },
    },
  });

  if (!guest) {
    return NextResponse.json({ error: "Guest not found" }, { status: 404 });
  }

  // quick derived summary — useful for a Customer 360 header
  const totalSpend = guest.bookings.reduce(
    (sum, b) => sum + paidAmount(b.payment),
    0
  );
  const cancellationRate =
    guest.bookings.length > 0
      ? guest.bookings.filter((b) => b.isCanceled).length / guest.bookings.length
      : 0;

  const stayedBookings = guest.bookings.filter((booking) => isCompletedStay(booking));
  const totalStays = stayedBookings.length;
  const openComplaints = guest.interactions.filter((i) => i.status !== "Resolved").length;

  const mostRecentStay = stayedBookings
    .map((b) => b.arrivalDate)
    .sort((a, b) => b.getTime() - a.getTime())[0];
  const lastStayDaysAgo = mostRecentStay
    ? Math.floor((Date.now() - mostRecentStay.getTime()) / (1000 * 60 * 60 * 24))
    : null;

  const tier = calcLoyaltyTier(totalStays, totalSpend);
  const segment = calcGuestSegment({
    totalStays,
    cancellationRate,
    openComplaints,
    lastStayDaysAgo,
  });

  return NextResponse.json({
    guest,
    summary: {
      totalBookings: guest.bookings.length,
      totalStays,
      totalSpend,
      cancellationRate,
      openComplaints,
      loyaltyTier: tier,
      tierPerks: TIER_PERKS[tier],
      segment,
      segmentLabel: SEGMENT_LABELS[segment],
    },
  });
  } catch (error) {
    return apiError(error);
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiSession(["front_desk", "manager", "admin"]);
  if (auth.error) return auth.error;
  try {
    const { id: idParam } = await params;
    const id = parseId(idParam);
    const body = validate.object(await req.json());
    const data: { firstName?: string; lastName?: string; email?: string; phone?: string; country?: string } = {};
    if (body.firstName !== undefined) data.firstName = validate.text(body.firstName, "firstName", 100);
    if (body.lastName !== undefined) data.lastName = validate.text(body.lastName, "lastName", 100);
    if (body.email !== undefined) data.email = validate.email(body.email);
    if (body.phone !== undefined) data.phone = validate.text(body.phone, "phone", 50);
    if (body.country !== undefined) data.country = validate.text(body.country, "country", 10).toUpperCase();
    const guest = await prisma.guest.update({ where: { id }, data });
    await writeAudit({ staffId: Number(auth.session.user.id), action: "guest.updated", entityType: "guest", entityId: id, details: { fields: Object.keys(data) } });
    return NextResponse.json(guest);
  } catch (error) { return apiError(error); }
}
