import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiError, requireApiSession } from "@/lib/api";

export async function GET() {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;
  try {
    const hotels = await prisma.hotel.findMany({
      orderBy: { id: "asc" },
      include: { roomTypes: { orderBy: { code: "asc" } } },
    });
    return NextResponse.json({ hotels });
  } catch (error) {
    return apiError(error);
  }
}
