import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiError, parsePagination, requireApiSession } from "@/lib/api";
import * as validate from "@/lib/validation";
import { writeAudit } from "@/lib/audit";

// GET /api/guests?search=&page=1&pageSize=20
export async function GET(req: NextRequest) {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;
  try {
    const { searchParams } = new URL(req.url);
    const search = (searchParams.get("search") ?? "").trim().slice(0, 100);
    const { page, pageSize } = parsePagination(searchParams);

  const where = search
    ? {
        OR: [
          { firstName: { contains: search, mode: "insensitive" as const } },
          { lastName: { contains: search, mode: "insensitive" as const } },
          { email: { contains: search, mode: "insensitive" as const } },
        ],
      }
    : {};

  const [guests, total] = await Promise.all([
    prisma.guest.findMany({
      where,
      skip: (page - 1) * pageSize,
      take: pageSize,
      orderBy: { id: "asc" },
      include: { _count: { select: { bookings: true, interactions: true } } },
    }),
    prisma.guest.count({ where }),
  ]);

    return NextResponse.json({ guests, total, page, pageSize });
  } catch (error) {
    return apiError(error);
  }
}

// POST /api/guests — create a guest manually (e.g. walk-in registration)
export async function POST(req: NextRequest) {
  const auth = await requireApiSession(["front_desk", "manager", "admin"]);
  if (auth.error) return auth.error;
  try {
    const body = validate.object(await req.json());

  const guest = await prisma.guest.create({
    data: {
      firstName: validate.text(body.firstName, "firstName", 100),
      lastName: validate.text(body.lastName, "lastName", 100),
      email: validate.email(body.email),
      phone: validate.text(body.phone, "phone", 50),
      country: validate.text(body.country, "country", 10).toUpperCase(),
    },
  });

    await writeAudit({ staffId: Number(auth.session.user.id), action: "guest.created", entityType: "guest", entityId: guest.id });
    return NextResponse.json(guest, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
