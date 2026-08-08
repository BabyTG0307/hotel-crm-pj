const fs = require("fs");
const { parse } = require("csv-parse/sync");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();
const source = process.argv[2];

if (!source) {
  throw new Error("Usage: node scripts/import-guests.js /path/to/guests.csv");
}

async function main() {
  const rows = parse(fs.readFileSync(source, "utf8"), {
    columns: true,
    skip_empty_lines: true,
  });

  const existingRows = await prisma.$queryRawUnsafe("SELECT guest_id FROM guests");
  const existingIds = new Set(existingRows.map((row) => Number(row.guest_id)));
  const missingRows = rows.filter((guest) => !existingIds.has(Number(guest.guest_id)));

  const batchSize = 2_000;
  for (let index = 0; index < missingRows.length; index += batchSize) {
    const data = missingRows.slice(index, index + batchSize).map((guest) => ({
      id: Number(guest.guest_id),
      firstName: guest.first_name,
      lastName: guest.last_name,
      email: guest.email,
      phone: guest.phone,
      country: guest.country,
      isRepeatedGuest: guest.is_repeated_guest === "True",
      previousCancellations: Number(guest.previous_cancellations),
      previousBookingsNotCanceled: Number(guest.previous_bookings_not_canceled),
    }));

    await prisma.guest.createMany({ data });
    console.log(`Imported ${Math.min(index + data.length, missingRows.length)}/${missingRows.length} missing guests`);
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
