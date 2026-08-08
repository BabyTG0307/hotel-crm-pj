import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiError, requireApiSession, ValidationError } from "@/lib/api";
import * as validate from "@/lib/validation";
import { assertStrongPassword, hashPassword } from "@/lib/security";
import { writeAudit } from "@/lib/audit";
import type { StaffRole } from "@/lib/permissions";

const roles: StaffRole[] = ["front_desk", "manager", "admin"];

export async function GET() {
  const auth = await requireApiSession(["admin"]);
  if (auth.error) return auth.error;
  try {
    const staff = await prisma.staff.findMany({
      select: { id: true, name: true, email: true, role: true, isActive: true, failedLoginAttempts: true, lockedUntil: true, createdAt: true, passwordChangedAt: true },
      orderBy: { id: "asc" },
    });
    return NextResponse.json({ staff });
  } catch (error) { return apiError(error); }
}

export async function POST(req: NextRequest) {
  const auth = await requireApiSession(["admin"]);
  if (auth.error) return auth.error;
  try {
    const body = validate.object(await req.json());
    const email = validate.email(body.email);
    const role = validate.text(body.role, "role") as StaffRole;
    if (!roles.includes(role)) throw new ValidationError("role is invalid");
    if (await prisma.staff.findUnique({ where: { email } })) throw new ValidationError("email already exists");
    const password = assertStrongPassword(body.password);
    const staff = await prisma.staff.create({ data: { name: validate.text(body.name, "name", 100), email, role, passwordHash: await hashPassword(password) }, select: { id: true, name: true, email: true, role: true, isActive: true } });
    await writeAudit({ staffId: Number(auth.session.user.id), action: "staff.created", entityType: "staff", entityId: staff.id, details: { email: staff.email, role: staff.role } });
    return NextResponse.json(staff, { status: 201 });
  } catch (error) { return apiError(error); }
}
