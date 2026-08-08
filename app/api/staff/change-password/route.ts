import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { apiError, requireApiSession, ValidationError } from "@/lib/api";
import * as validate from "@/lib/validation";
import { assertStrongPassword, hashPassword } from "@/lib/security";
import { writeAudit } from "@/lib/audit";

export async function POST(req: NextRequest) {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;
  try {
    const body = validate.object(await req.json());
    const currentPassword = validate.text(body.currentPassword, "currentPassword", 500);
    const newPassword = assertStrongPassword(body.newPassword);
    const id = Number(auth.session.user.id);
    const staff = await prisma.staff.findUnique({ where: { id } });
    if (!staff || !(await bcrypt.compare(currentPassword, staff.passwordHash))) throw new ValidationError("Current password is incorrect");
    await prisma.staff.update({ where: { id }, data: { passwordHash: await hashPassword(newPassword), passwordChangedAt: new Date(), updatedAt: new Date(), failedLoginAttempts: 0, lockedUntil: null } });
    await writeAudit({ staffId: id, action: "password.changed", entityType: "staff", entityId: id });
    return NextResponse.json({ success: true });
  } catch (error) { return apiError(error); }
}
