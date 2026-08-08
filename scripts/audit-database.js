const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function scalar(sql) {
  const [row] = await prisma.$queryRawUnsafe(sql);
  return Number(row.count);
}

async function main() {
  const tables = ["hotels", "room_types", "guests", "bookings", "payments", "interactions", "staff"];
  const idColumns = {
    hotels: "hotel_id",
    room_types: "room_type_id",
    guests: "guest_id",
    bookings: "booking_id",
    payments: "payment_id",
    interactions: "interaction_id",
    staff: "staff_id",
  };

  const counts = {};
  const duplicateIds = {};
  const nullIds = {};

  for (const table of tables) {
    const id = idColumns[table];
    counts[table] = await scalar(`SELECT count(*) FROM ${table}`);
    duplicateIds[table] = await scalar(
      `SELECT count(*) FROM (SELECT ${id} FROM ${table} GROUP BY ${id} HAVING count(*) > 1) duplicate_rows`,
    );
    nullIds[table] = await scalar(`SELECT count(*) FROM ${table} WHERE ${id} IS NULL`);
  }

  const checks = {
    duplicateGuestEmails: await scalar(
      "SELECT count(*) FROM (SELECT email FROM guests GROUP BY email HAVING count(*) > 1) duplicate_rows",
    ),
    duplicatePaymentBookings: await scalar(
      "SELECT count(*) FROM (SELECT booking_id FROM payments GROUP BY booking_id HAVING count(*) > 1) duplicate_rows",
    ),
    orphans: {
      bookingGuest: await scalar(
        "SELECT count(*) FROM bookings b LEFT JOIN guests g ON g.guest_id = b.guest_id WHERE g.guest_id IS NULL",
      ),
      bookingHotel: await scalar(
        "SELECT count(*) FROM bookings b LEFT JOIN hotels h ON h.hotel_id = b.hotel_id WHERE h.hotel_id IS NULL",
      ),
      bookingRoom: await scalar(
        "SELECT count(*) FROM bookings b LEFT JOIN room_types r ON r.room_type_id = b.room_type_id WHERE r.room_type_id IS NULL",
      ),
      paymentBooking: await scalar(
        "SELECT count(*) FROM payments p LEFT JOIN bookings b ON b.booking_id = p.booking_id WHERE b.booking_id IS NULL",
      ),
      interactionBooking: await scalar(
        "SELECT count(*) FROM interactions i LEFT JOIN bookings b ON b.booking_id = i.booking_id WHERE b.booking_id IS NULL",
      ),
      interactionGuest: await scalar(
        "SELECT count(*) FROM interactions i LEFT JOIN guests g ON g.guest_id = i.guest_id WHERE g.guest_id IS NULL",
      ),
      interactionHotel: await scalar(
        "SELECT count(*) FROM interactions i LEFT JOIN hotels h ON h.hotel_id = i.hotel_id WHERE h.hotel_id IS NULL",
      ),
    },
    invalidDates: {
      arrival: await scalar(
        "SELECT count(*) FROM bookings WHERE arrival_date IS NOT NULL AND arrival_date::text !~ '^\\d{4}-\\d{2}-\\d{2}'",
      ),
      payment: await scalar(
        "SELECT count(*) FROM payments WHERE reservation_status_date IS NOT NULL AND reservation_status_date::text !~ '^\\d{4}-\\d{2}-\\d{2}'",
      ),
      reported: await scalar(
        "SELECT count(*) FROM interactions WHERE reported_at IS NOT NULL AND reported_at::text !~ '^\\d{4}-\\d{2}-\\d{2}'",
      ),
      resolved: await scalar(
        "SELECT count(*) FROM interactions WHERE resolved_at IS NOT NULL AND resolved_at::text !~ '^\\d{4}-\\d{2}-\\d{2}'",
      ),
    },
  };

  const nullableValues = {};
  const columns = await prisma.$queryRawUnsafe(`
    SELECT table_name, column_name
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name IN ('hotels', 'room_types', 'guests', 'bookings', 'payments', 'interactions')
    ORDER BY table_name, ordinal_position
  `);
  for (const { table_name: table, column_name: column } of columns) {
    const nullCount = await scalar(
      `SELECT count(*) FROM ${table} WHERE ${column} IS NULL OR (${column}::text = '')`,
    );
    if (nullCount > 0) nullableValues[`${table}.${column}`] = nullCount;
  }

  console.log(JSON.stringify({ counts, duplicateIds, nullIds, ...checks, nullableValues }, null, 2));
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
