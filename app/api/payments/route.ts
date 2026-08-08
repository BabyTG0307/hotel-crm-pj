import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiError, requireApiSession, ValidationError } from "@/lib/api";
import * as validate from "@/lib/validation";
import { writeAudit } from "@/lib/audit";

export async function POST(req: NextRequest) {
  const auth = await requireApiSession(["front_desk", "manager", "admin"]);
  if (auth.error) return auth.error;
  try {
    const body = validate.object(await req.json());
    const bookingId = validate.integer(body.bookingId, "bookingId", 1);
    const booking = await prisma.booking.findUnique({ where: { id: bookingId }, include: { payment: true } });
    if (!booking) throw new ValidationError("bookingId does not exist");
    if (booking.payment) throw new ValidationError("This booking already has a payment");
    const payment = await prisma.payment.create({ data: { bookingId, amount: validate.numberValue(body.amount, "amount", 0.01), paymentMethod: validate.text(body.paymentMethod, "paymentMethod", 50), paymentStatus: "Paid", depositType: booking.depositType, reservationStatusDate: new Date() } });
    await writeAudit({ staffId: Number(auth.session.user.id), action: "payment.created", entityType: "payment", entityId: payment.id, details: { bookingId, amount: payment.amount } });
    return NextResponse.json(payment, { status: 201 });
  } catch (error) { return apiError(error); }
}
