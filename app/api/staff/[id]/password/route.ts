import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiError, parseId, requireApiSession } from "@/lib/api";
import * as validate from "@/lib/validation";
import { assertStrongPassword, hashPassword } from "@/lib/security";
import { writeAudit } from "@/lib/audit";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiSession(["admin"]);
  if (auth.error) return auth.error;
  try {
    const { id: idParam } = await params;
    const id = parseId(idParam);
    const body = validate.object(await req.json());
    const password = assertStrongPassword(body.password);
    await prisma.staff.update({ where: { id }, data: { passwordHash: await hashPassword(password), passwordChangedAt: new Date(), updatedAt: new Date(), failedLoginAttempts: 0, lockedUntil: null } });
    await writeAudit({ staffId: Number(auth.session.user.id), action: "password.reset", entityType: "staff", entityId: id });
    return NextResponse.json({ success: true });
  } catch (error) { return apiError(error); }
}
