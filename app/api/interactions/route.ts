import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiError, parseId, parsePagination, requireApiSession, ValidationError } from "@/lib/api";
import * as validate from "@/lib/validation";
import { writeAudit } from "@/lib/audit";

// GET /api/interactions?status=Open&hotelId=
export async function GET(req: NextRequest) {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;
  try {
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const hotelId = searchParams.get("hotelId");

  const { page, pageSize } = parsePagination(searchParams);
  const where = {
      ...(status ? { status } : {}),
      ...(hotelId ? { hotelId: parseId(hotelId, "hotelId") } : {}),
  };
  const [interactions, total] = await Promise.all([
  prisma.interaction.findMany({
    where,
    include: { guest: true, hotel: true, booking: true, assignedTo: { select: { id: true, name: true } } },
    orderBy: { reportedAt: "desc" },
    skip: (page - 1) * pageSize,
    take: pageSize,
  }),
  prisma.interaction.count({ where }),
  ]);

  return NextResponse.json({ interactions, total, page, pageSize });
  } catch (error) {
    return apiError(error);
  }
}

// POST /api/interactions — log a new complaint/inquiry
export async function POST(req: NextRequest) {
  const auth = await requireApiSession(["front_desk", "manager", "admin"]);
  if (auth.error) return auth.error;
  try {
  const body = validate.object(await req.json());
  const bookingId = validate.integer(body.bookingId, "bookingId", 1);
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    select: { guestId: true, hotelId: true },
  });
  if (!booking) throw new ValidationError("bookingId does not exist");
  const priority = body.priority === undefined ? "Normal" : validate.text(body.priority, "priority", 20);
  const slaHours: Record<string, number> = { Urgent: 4, High: 12, Normal: 48, Low: 72 };
  if (!slaHours[priority]) throw new ValidationError("priority must be Urgent, High, Normal, or Low");

  const interaction = await prisma.interaction.create({
    data: {
      bookingId,
      guestId: booking.guestId,
      hotelId: booking.hotelId,
      category: validate.text(body.category, "category", 50),
      channel: validate.text(body.channel, "channel", 50),
      reportedAt: new Date(),
      status: "Open",
      description: body.description === undefined ? null : validate.text(body.description, "description", 5000),
      priority,
      assignedToStaffId: Number(auth.session.user.id),
      dueAt: new Date(Date.now() + slaHours[priority] * 60 * 60 * 1000),
    },
  });

  await writeAudit({ staffId: Number(auth.session.user.id), action: "interaction.created", entityType: "interaction", entityId: interaction.id, details: { bookingId } });
  return NextResponse.json(interaction, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
