import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiError, parseId, requireApiSession, ValidationError } from "@/lib/api";
import * as validate from "@/lib/validation";
import type { Prisma } from "@prisma/client";
import { writeAudit } from "@/lib/audit";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;
  try {
  const { id } = await params;
  const booking = await prisma.booking.findUnique({
    where: { id: parseId(id) },
    include: { guest: true, hotel: true, roomType: true, payment: true, interactions: true },
  });

  if (!booking) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }
  return NextResponse.json(booking);
  } catch (error) {
    return apiError(error);
  }
}

// PATCH /api/bookings/:id — e.g. cancel a booking, update dates
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiSession(["manager", "admin"]);
  if (auth.error) return auth.error;
  try {
  const { id } = await params;
  const body = validate.object(await req.json());
  const allowed = new Set([
    "arrivalDate", "nightsWeekend", "nightsWeek", "adults", "children", "babies",
    "adr", "isCanceled", "specialRequests", "reservationStatus", "roomTypeId",
  ]);
  const unexpected = Object.keys(body).filter((key) => !allowed.has(key));
  if (unexpected.length) throw new ValidationError(`Fields cannot be updated: ${unexpected.join(", ")}`);

  const data: Prisma.BookingUpdateInput = {};
  if (body.arrivalDate !== undefined) data.arrivalDate = validate.dateValue(body.arrivalDate, "arrivalDate");
  for (const field of ["nightsWeekend", "nightsWeek", "children", "babies", "specialRequests"] as const) {
    if (body[field] !== undefined) data[field] = validate.integer(body[field], field);
  }
  if (body.adults !== undefined) data.adults = validate.integer(body.adults, "adults", 1);
  if (body.adr !== undefined) data.adr = validate.numberValue(body.adr, "adr");
  if (body.isCanceled !== undefined) data.isCanceled = validate.booleanValue(body.isCanceled, "isCanceled");
  if (body.reservationStatus !== undefined) data.reservationStatus = validate.text(body.reservationStatus, "reservationStatus", 50);
  if (body.roomTypeId !== undefined) {
    const roomTypeId = validate.integer(body.roomTypeId, "roomTypeId", 1);
    const current = await prisma.booking.findUnique({ where: { id: parseId(id) }, select: { hotelId: true } });
    if (!current) return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    const room = await prisma.roomType.findUnique({ where: { id: roomTypeId } });
    if (!room || room.hotelId !== current.hotelId) throw new ValidationError("roomTypeId does not belong to the booking hotel");
    data.roomType = { connect: { id: roomTypeId } };
  }

  const booking = await prisma.booking.update({
    where: { id: parseId(id) },
    data,
  });

  await writeAudit({ staffId: Number(auth.session.user.id), action: "booking.updated", entityType: "booking", entityId: booking.id, details: { fields: Object.keys(body) } });

  return NextResponse.json(booking);
  } catch (error) {
    return apiError(error);
  }
}
