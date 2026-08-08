import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiError, requireApiSession } from "@/lib/api";

export async function GET() {
  const auth = await requireApiSession(["manager", "admin"]);
  if (auth.error) return auth.error;
  try {
    const staff = await prisma.staff.findMany({ where: { isActive: true }, select: { id: true, name: true, role: true }, orderBy: { name: "asc" } });
    return NextResponse.json({ staff });
  } catch (error) { return apiError(error); }
}
