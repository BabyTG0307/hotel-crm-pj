import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiError, parseId, requireApiSession, ValidationError } from "@/lib/api";
import * as validate from "@/lib/validation";
import { writeAudit } from "@/lib/audit";

const statuses = ["Paid", "Refunded", "Forfeited", "Charged (No-Show)"];

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiSession(["manager", "admin"]);
  if (auth.error) return auth.error;
  try {
    const { id: idParam } = await params;
    const id = parseId(idParam); const body = validate.object(await req.json());
    const data: { paymentStatus?: string; amount?: number; paymentMethod?: string; reservationStatusDate: Date } = { reservationStatusDate: new Date() };
    if (body.paymentStatus !== undefined) { const status = validate.text(body.paymentStatus, "paymentStatus", 50); if (!statuses.includes(status)) throw new ValidationError("paymentStatus is invalid"); data.paymentStatus = status; }
    if (body.amount !== undefined) data.amount = validate.numberValue(body.amount, "amount", 0.01);
    if (body.paymentMethod !== undefined) data.paymentMethod = validate.text(body.paymentMethod, "paymentMethod", 50);
    const payment = await prisma.payment.update({ where: { id }, data });
    await writeAudit({ staffId: Number(auth.session.user.id), action: "payment.updated", entityType: "payment", entityId: id, details: { status: payment.paymentStatus, amount: payment.amount } });
    return NextResponse.json(payment);
  } catch (error) { return apiError(error); }
}
