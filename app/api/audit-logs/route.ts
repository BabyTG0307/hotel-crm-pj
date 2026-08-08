import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiError, parsePagination, requireApiSession } from "@/lib/api";

export async function GET(req: NextRequest) {
  const auth = await requireApiSession(["admin"]);
  if (auth.error) return auth.error;
  try {
    const { searchParams } = new URL(req.url);
    const { page, pageSize } = parsePagination(searchParams);
    const action = searchParams.get("action")?.trim();
    const where = action ? { action: { contains: action, mode: "insensitive" as const } } : {};
    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({ where, include: { staff: { select: { name: true, email: true } } }, orderBy: { createdAt: "desc" }, skip: (page - 1) * pageSize, take: pageSize }),
      prisma.auditLog.count({ where }),
    ]);
    return NextResponse.json({ logs, total, page, pageSize });
  } catch (error) { return apiError(error); }
}
