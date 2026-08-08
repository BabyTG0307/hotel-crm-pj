import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiError, parseId, parsePagination, requireApiSession, ValidationError } from "@/lib/api";
import * as validate from "@/lib/validation";
import { writeAudit } from "@/lib/audit";
import { getRoomTypeAvailability } from "@/lib/availability";

// GET /api/bookings?hotelId=&isCanceled=&page=1&pageSize=20
export async function GET(req: NextRequest) {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;
  try {
  const { searchParams } = new URL(req.url);
  const hotelId = searchParams.get("hotelId");
  const isCanceled = searchParams.get("isCanceled");
  const search = searchParams.get("search")?.trim();
  const arrivalFrom = searchParams.get("arrivalFrom");
  const arrivalTo = searchParams.get("arrivalTo");
  const { page, pageSize } = parsePagination(searchParams);

  const where = {
    ...(hotelId ? { hotelId: parseId(hotelId, "hotelId") } : {}),
    ...(isCanceled !== null
      ? isCanceled === "true" || isCanceled === "false"
        ? { isCanceled: isCanceled === "true" }
        : (() => { throw new ValidationError("isCanceled must be true or false"); })()
      : {}),
    ...(search
      ? {
          OR: [
            ...(Number.isInteger(Number(search)) ? [{ id: Number(search) }] : []),
            { guest: { firstName: { contains: search, mode: "insensitive" as const } } },
            { guest: { lastName: { contains: search, mode: "insensitive" as const } } },
            { guest: { email: { contains: search, mode: "insensitive" as const } } },
          ],
        }
      : {}),
    ...(arrivalFrom || arrivalTo
      ? { arrivalDate: { ...(arrivalFrom ? { gte: validate.dateValue(arrivalFrom, "arrivalFrom") } : {}), ...(arrivalTo ? { lte: validate.dateValue(arrivalTo, "arrivalTo") } : {}) } }
      : {}),
  };

  const [bookings, total] = await Promise.all([
    prisma.booking.findMany({
      where,
      include: { guest: true, hotel: true, roomType: true, payment: true },
      skip: (page - 1) * pageSize,
      take: pageSize,
      orderBy: { arrivalDate: "desc" },
    }),
    prisma.booking.count({ where }),
  ]);

  return NextResponse.json({ bookings, total, page, pageSize });
  } catch (error) {
    return apiError(error);
  }
}

// POST /api/bookings — create a new reservation
export async function POST(req: NextRequest) {
  const auth = await requireApiSession(["front_desk", "manager", "admin"]);
  if (auth.error) return auth.error;
  try {
  const body = validate.object(await req.json());
  const guestId = validate.integer(body.guestId, "guestId", 1);
  const hotelId = validate.integer(body.hotelId, "hotelId", 1);
  const roomTypeId = validate.integer(body.roomTypeId, "roomTypeId", 1);

  const [guest, roomType] = await Promise.all([
    prisma.guest.findUnique({ where: { id: guestId }, select: { id: true } }),
    prisma.roomType.findUnique({ where: { id: roomTypeId }, select: { hotelId: true } }),
  ]);
  if (!guest) throw new ValidationError("guestId does not exist");
  if (!roomType || roomType.hotelId !== hotelId) {
    throw new ValidationError("roomTypeId does not belong to hotelId");
  }
  const arrivalDate = validate.dateValue(body.arrivalDate, "arrivalDate");
  const nightsWeekend = validate.integer(body.nightsWeekend, "nightsWeekend");
  const nightsWeek = validate.integer(body.nightsWeek, "nightsWeek");
  const availability = await getRoomTypeAvailability(roomTypeId, arrivalDate, nightsWeekend + nightsWeek);
  if (availability?.configured && availability.available === 0) throw new ValidationError("No rooms are available for the selected dates");

  const booking = await prisma.booking.create({
    data: {
      guestId,
      hotelId,
      roomTypeId,
      arrivalDate,
      nightsWeekend,
      nightsWeek,
      leadTime: validate.integer(body.leadTime, "leadTime"),
      adults: validate.integer(body.adults, "adults", 1),
      children: body.children === undefined ? 0 : validate.integer(body.children, "children"),
      babies: body.babies === undefined ? 0 : validate.integer(body.babies, "babies"),
      adr: validate.numberValue(body.adr, "adr"),
      isCanceled: false,
      marketSegment: validate.text(body.marketSegment, "marketSegment", 50),
      distributionChannel: validate.text(body.distributionChannel, "distributionChannel", 50),
      depositType: validate.text(body.depositType, "depositType", 50),
      customerType: validate.text(body.customerType, "customerType", 50),
      specialRequests: body.specialRequests === undefined ? 0 : validate.integer(body.specialRequests, "specialRequests"),
      reservationStatus: "Confirmed",
    },
  });

  await writeAudit({ staffId: Number(auth.session.user.id), action: "booking.created", entityType: "booking", entityId: booking.id, details: { guestId, hotelId, roomTypeId } });
  return NextResponse.json(booking, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
