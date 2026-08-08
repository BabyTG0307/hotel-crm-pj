import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiError, parseId, requireApiSession, ValidationError } from "@/lib/api";
import * as validate from "@/lib/validation";
import { writeAudit } from "@/lib/audit";
import type { StaffRole } from "@/lib/permissions";

const roles: StaffRole[] = ["front_desk", "manager", "admin"];

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiSession(["admin"]);
  if (auth.error) return auth.error;
  try {
    const { id: idParam } = await params;
    const id = parseId(idParam);
    const body = validate.object(await req.json());
    const current = await prisma.staff.findUnique({ where: { id } });
    if (!current) return NextResponse.json({ error: "Staff not found" }, { status: 404 });
    const data: { name?: string; role?: string; isActive?: boolean; lockedUntil?: null; failedLoginAttempts?: number; updatedAt: Date } = { updatedAt: new Date() };
    if (body.name !== undefined) data.name = validate.text(body.name, "name", 100);
    if (body.role !== undefined) {
      const role = validate.text(body.role, "role") as StaffRole;
      if (!roles.includes(role)) throw new ValidationError("role is invalid");
      data.role = role;
    }
    if (body.isActive !== undefined) data.isActive = validate.booleanValue(body.isActive, "isActive");
    if (body.unlock === true) { data.lockedUntil = null; data.failedLoginAttempts = 0; }
    if (id === Number(auth.session.user.id) && (data.isActive === false || (data.role && data.role !== "admin"))) {
      throw new ValidationError("You cannot deactivate or remove your own admin role");
    }
    const updated = await prisma.staff.update({ where: { id }, data, select: { id: true, name: true, email: true, role: true, isActive: true, lockedUntil: true } });
    await writeAudit({ staffId: Number(auth.session.user.id), action: "staff.updated", entityType: "staff", entityId: id, details: { role: updated.role, isActive: updated.isActive } });
    return NextResponse.json(updated);
  } catch (error) { return apiError(error); }
}
