import { prisma } from "@/lib/prisma";

export async function getRoomTypeAvailability(roomTypeId: number, arrivalDate: Date, nights: number) {
  const roomType = await prisma.roomType.findUnique({ where: { id: roomTypeId }, include: { hotel: true } });
  if (!roomType) return null;
  const departureDate = new Date(arrivalDate.getTime() + Math.max(1, nights) * 24 * 60 * 60 * 1000);
  const rows = await prisma.$queryRaw<Array<{ booked: number }>>`
    SELECT count(*)::integer AS booked
    FROM bookings
    WHERE room_type_id = ${roomTypeId}
      AND is_canceled = false
      AND arrival_date < ${departureDate}
      AND arrival_date + ((nights_weekend + nights_week) * INTERVAL '1 day') > ${arrivalDate}
  `;
  const booked = rows[0]?.booked ?? 0;
  return { roomTypeId, hotelId: roomType.hotelId, inventory: roomType.inventory, booked, available: roomType.inventory > 0 ? Math.max(0, roomType.inventory - booked) : null, configured: roomType.inventory > 0, arrivalDate, departureDate };
}
