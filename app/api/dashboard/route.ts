import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiError, requireApiSession } from "@/lib/api";

export async function GET() {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;

  try {
    const [totalBookings, canceledBookings, paid, averageAdr, openComplaints, hotels, groupedHotels, monthly] =
      await Promise.all([
        prisma.booking.count(),
        prisma.booking.count({ where: { isCanceled: true } }),
        prisma.payment.aggregate({ where: { paymentStatus: "Paid" }, _sum: { amount: true } }),
        prisma.booking.aggregate({ where: { isCanceled: false }, _avg: { adr: true } }),
        prisma.interaction.count({ where: { status: { not: "Resolved" } } }),
        prisma.hotel.findMany({ select: { id: true, name: true } }),
        prisma.booking.groupBy({ by: ["hotelId"], _count: { _all: true } }),
        prisma.$queryRaw<Array<{ month: string; revenue: number }>>`
          SELECT to_char(reservation_status_date, 'YYYY-MM') AS month,
                 SUM(amount)::double precision AS revenue
          FROM payments
          WHERE payment_status = 'Paid'
          GROUP BY 1
          ORDER BY 1 DESC
          LIMIT 12
        `,
      ]);

    const names = new Map(hotels.map((hotel) => [hotel.id, hotel.name]));
    return NextResponse.json({
      totalBookings,
      cancellationRate: totalBookings ? (canceledBookings / totalBookings) * 100 : 0,
      totalRevenue: paid._sum.amount ?? 0,
      avgAdr: averageAdr._avg.adr ?? 0,
      openComplaints,
      hotelBreakdown: groupedHotels.map((hotel) => ({
        name: names.get(hotel.hotelId) ?? `Hotel ${hotel.hotelId}`,
        bookings: hotel._count._all,
      })),
      monthlyRevenue: monthly.reverse(),
    });
  } catch (error) {
    return apiError(error);
  }
}
