const bcrypt = require("bcryptjs");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  const email = (process.env.ADMIN_EMAIL || "admin@meridian.local").toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "changeme123";
  const passwordHash = await bcrypt.hash(password, 12);

  await prisma.staff.upsert({
    where: { email },
    update: { name: "Admin", passwordHash, role: "admin" },
    create: { name: "Admin", email, passwordHash, role: "admin" },
  });

  console.log(`Admin account is ready: ${email}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
