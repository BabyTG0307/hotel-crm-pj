import { test, expect, type Page } from "@playwright/test";
import { loadEnvConfig } from "@next/env";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

loadEnvConfig(process.cwd());
const prisma = new PrismaClient();
const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
const adminEmail = `e2e-admin-${suffix}@meridian.local`;
const frontDeskEmail = `e2e-front-${suffix}@meridian.local`;
const lockEmail = `e2e-lock-${suffix}@meridian.local`;
const password = "E2e-Secure-2026!";
const guestEmail = `e2e-guest-${suffix}@example.com`;

async function login(page: Page, email: string) {
  await page.goto("/");
  await expect(page).toHaveURL(/\/login/);
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL("/");
}

test.beforeAll(async () => {
  const passwordHash = await bcrypt.hash(password, 10);
  await prisma.staff.createMany({ data: [
    { name: "E2E Admin", email: adminEmail, passwordHash, role: "admin" },
    { name: "E2E Front Desk", email: frontDeskEmail, passwordHash, role: "front_desk" },
    { name: "E2E Lock Test", email: lockEmail, passwordHash, role: "front_desk" },
  ] });
});

test.afterAll(async () => {
  await prisma.guest.deleteMany({ where: { email: guestEmail } });
  await prisma.staff.deleteMany({ where: { email: { in: [adminEmail, frontDeskEmail, lockEmail] } } });
  await prisma.$disconnect();
});

test("admin can login, create a guest, and access security pages", async ({ page }) => {
  await login(page, adminEmail);
  await expect(page.getByText("The ledger, at a glance")).toBeVisible();
  await page.getByRole("link", { name: /Guests/ }).click();
  await page.getByRole("button", { name: "+ เพิ่มแขก" }).click();
  await page.locator('input[name="firstName"]').fill("E2E");
  await page.locator('input[name="lastName"]').fill("Guest");
  await page.locator('input[name="email"]').fill(guestEmail);
  await page.locator('input[name="phone"]').fill("02000000000");
  await page.locator('input[name="country"]').fill("LAO");
  await page.getByRole("button", { name: "บันทึกแขก" }).click();
  await expect(page.getByText(guestEmail)).toBeVisible();
  await page.getByRole("link", { name: /Staff/ }).click();
  await expect(page.getByText("Staff accounts")).toBeVisible();
  await expect(page.getByRole("link", { name: /Audit/ })).toBeVisible();
});

test("front desk cannot see admin navigation or edit bookings", async ({ page }) => {
  await login(page, frontDeskEmail);
  await expect(page.getByRole("link", { name: /Audit/ })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Inventory/ })).toHaveCount(0);
  await page.goto("/bookings/1");
  await expect(page.getByText("เฉพาะ Manager หรือ Admin เท่านั้นที่แก้ไข Booking ได้")).toBeVisible();
});

test("account is locked after five failed login attempts", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/login/);
  for (let attempt = 0; attempt < 5; attempt += 1) {
    await page.locator('input[type="email"]').fill(lockEmail);
    await page.locator('input[type="password"]').fill("Wrong-Password-2026!");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByText("อีเมลหรือรหัสผ่านไม่ถูกต้อง")).toBeVisible();
  }
  const locked = await prisma.staff.findUnique({ where: { email: lockEmail } });
  expect(locked?.lockedUntil && locked.lockedUntil > new Date()).toBeTruthy();
});
