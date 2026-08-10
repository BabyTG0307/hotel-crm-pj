import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { Pool } from "pg";

// Prevent creating a new PrismaClient on every hot-reload in dev
const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  postgresPool?: Pool;
};

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is required");
}

const postgresPool =
  globalForPrisma.postgresPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 5,
  });
const adapter = new PrismaPg(postgresPool);

export const prisma = globalForPrisma.prisma ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
  globalForPrisma.postgresPool = postgresPool;
}
