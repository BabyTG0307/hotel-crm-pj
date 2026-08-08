import { PrismaClient } from "@prisma/client";
import { parse } from "csv-parse/sync";
import bcrypt from "bcryptjs";
import fs from "fs";
import path from "path";

const prisma = new PrismaClient();
const DATA_DIR = process.env.DATA_DIR ?? path.join(__dirname, "../data");

function readCsv(filename: string) {
  const raw = fs.readFileSync(path.join(DATA_DIR, filename), "utf-8");
  return parse(raw, { columns: true, skip_empty_lines: true });
}

async function main() {
  console.log("Seeding default staff login (admin@meridian.local / changeme123)...");
  await prisma.staff.upsert({
    where: { email: "admin@meridian.local" },
    update: {},
    create: {
      name: "Admin",
      email: "admin@meridian.local",
      passwordHash: await bcrypt.hash("changeme123", 10),
      role: "admin",
    },
  });

  console.log("Seeding hotels...");
  const hotels = readCsv("hotels.csv");
  await prisma.hotel.createMany({
    data: hotels.map((h: any) => ({ id: Number(h.hotel_id), name: h.name, type: h.type })),
    skipDuplicates: true,
  });

  console.log("Seeding room_types...");
  const roomTypes = readCsv("room_types.csv");
  await prisma.roomType.createMany({
    data: roomTypes.map((r: any) => ({
        id: Number(r.room_type_id),
        hotelId: Number(r.hotel_id),
        code: r.code,
    })),
    skipDuplicates: true,
  });

  console.log("Seeding guests (this is the big one, ~119k rows)...");
  const guests = readCsv("guests.csv");
  const guestBatchSize = 2000;
  for (let i = 0; i < guests.length; i += guestBatchSize) {
    const batch = guests.slice(i, i + guestBatchSize).map((g: any) => ({
      id: Number(g.guest_id),
      firstName: g.first_name,
      lastName: g.last_name,
      email: g.email,
      phone: g.phone,
      country: g.country,
      isRepeatedGuest: g.is_repeated_guest === "True",
      previousCancellations: Number(g.previous_cancellations),
      previousBookingsNotCanceled: Number(g.previous_bookings_not_canceled),
    }));
    await prisma.guest.createMany({ data: batch, skipDuplicates: true });
    console.log(`  guests ${i + batch.length}/${guests.length}`);
  }

  console.log("Seeding bookings...");
  const bookings = readCsv("bookings.csv");
  for (let i = 0; i < bookings.length; i += guestBatchSize) {
    const batch = bookings.slice(i, i + guestBatchSize).map((b: any) => ({
      id: Number(b.booking_id),
      guestId: Number(b.guest_id),
      hotelId: Number(b.hotel_id),
      roomTypeId: Number(b.room_type_id),
      arrivalDate: new Date(b.arrival_date),
      nightsWeekend: Number(b.nights_weekend),
      nightsWeek: Number(b.nights_week),
      leadTime: Number(b.lead_time),
      adults: Number(b.adults),
      children: Number(b.children),
      babies: Number(b.babies),
      adr: Number(b.adr),
      isCanceled: b.is_canceled === "True",
      marketSegment: b.market_segment,
      distributionChannel: b.distribution_channel,
      depositType: b.deposit_type,
      customerType: b.customer_type,
      specialRequests: Number(b.special_requests),
      reservationStatus: b.reservation_status,
    }));
    await prisma.booking.createMany({ data: batch, skipDuplicates: true });
    console.log(`  bookings ${i + batch.length}/${bookings.length}`);
  }

  console.log("Seeding payments...");
  const payments = readCsv("payments.csv");
  for (let i = 0; i < payments.length; i += guestBatchSize) {
    const batch = payments.slice(i, i + guestBatchSize).map((p: any) => ({
      id: Number(p.payment_id),
      bookingId: Number(p.booking_id),
      amount: Number(p.amount),
      paymentMethod: p.payment_method,
      paymentStatus: p.payment_status,
      depositType: p.deposit_type,
      reservationStatusDate: new Date(p.reservation_status_date),
    }));
    await prisma.payment.createMany({ data: batch, skipDuplicates: true });
    console.log(`  payments ${i + batch.length}/${payments.length}`);
  }

  console.log("Seeding interactions...");
  const interactions = readCsv("interactions.csv");
  for (let i = 0; i < interactions.length; i += guestBatchSize) {
    const batch = interactions.slice(i, i + guestBatchSize).map((it: any) => ({
        id: Number(it.interaction_id),
        bookingId: Number(it.booking_id),
        guestId: Number(it.guest_id),
        hotelId: Number(it.hotel_id),
        category: it.category,
        channel: it.channel,
        reportedAt: new Date(it.reported_at),
        status: it.status,
        resolvedAt: it.resolved_at ? new Date(it.resolved_at) : null,
    }));
    await prisma.interaction.createMany({ data: batch, skipDuplicates: true });
  }

  console.log("Done seeding all 6 tables.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
