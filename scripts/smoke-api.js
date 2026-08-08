const crypto = require("node:crypto");
const bcrypt = require("bcryptjs");
const { PrismaClient } = require("@prisma/client");

const baseUrl = process.env.APP_URL || "http://localhost:3000";
let email = process.env.ADMIN_EMAIL || "";
let password = process.env.ADMIN_PASSWORD || "";
let temporaryStaffEmail = "";

function cookiePairs(headers) {
  return headers.getSetCookie().map((cookie) => cookie.split(";", 1)[0]);
}

async function main() {
  if (!email || !password) {
    const prisma = new PrismaClient();
    temporaryStaffEmail = `smoke-${Date.now()}@meridian.local`;
    email = temporaryStaffEmail;
    password = crypto.randomBytes(24).toString("base64url");
    await prisma.staff.create({
      data: { name: "API Smoke Test", email, passwordHash: await bcrypt.hash(password, 10), role: "admin" },
    });
    await prisma.$disconnect();
  }
  const csrfResponse = await fetch(`${baseUrl}/api/auth/csrf`);
  const { csrfToken } = await csrfResponse.json();
  const csrfCookies = cookiePairs(csrfResponse.headers);

  const loginResponse = await fetch(`${baseUrl}/api/auth/callback/credentials`, {
    method: "POST",
    redirect: "manual",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
      cookie: csrfCookies.join("; "),
    },
    body: new URLSearchParams({ csrfToken, email, password, callbackUrl: `${baseUrl}/` }),
  });
  const cookies = [...csrfCookies, ...cookiePairs(loginResponse.headers)].join("; ");
  if (![200, 302].includes(loginResponse.status) || !cookies.includes("session-token")) {
    throw new Error(`Login failed with HTTP ${loginResponse.status}`);
  }

  const checks = [
    ["dashboard", "/api/dashboard"],
    ["health", "/api/health"],
    ["reference-data", "/api/reference-data"],
    ["availability", "/api/availability?roomTypeId=1&arrivalDate=2026-08-08&nights=1"],
    ["guests", "/api/guests?page=1&pageSize=1"],
    ["guest360", "/api/guests/1"],
    ["bookings", "/api/bookings?page=1&pageSize=1"],
    ["booking-detail", "/api/bookings/1"],
    ["interactions", "/api/interactions?page=1&pageSize=1"],
    ["interaction-detail", "/api/interactions/1"],
    ["staff", "/api/staff"],
    ["audit-logs", "/api/audit-logs?pageSize=1"],
  ];

  for (const [name, path] of checks) {
    const response = await fetch(`${baseUrl}${path}`, { headers: { cookie: cookies } });
    const body = await response.json();
    if (!response.ok || body.error) throw new Error(`${name} failed: ${JSON.stringify(body)}`);
    console.log(`✓ ${name} (${response.status})`);
  }

  const invalidChecks = [
    ["guest-validation", "/api/guests", { firstName: "" }],
    ["booking-validation", "/api/bookings", { guestId: 0 }],
    ["booking-update-allowlist", "/api/bookings/1", { guestId: 2 }, "PATCH"],
    ["interaction-status-validation", "/api/interactions/1", { status: "Invalid" }, "PATCH"],
    ["payment-validation", "/api/payments", { bookingId: 0 }],
    ["staff-password-policy", "/api/staff", { name: "Bad", email: "bad@example.com", role: "front_desk", password: "weak" }],
  ];
  for (const [name, path, body, method = "POST"] of invalidChecks) {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: { cookie: cookies, "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    if (response.status !== 400) throw new Error(`${name} expected 400, received ${response.status}`);
    console.log(`✓ ${name} rejected invalid input (400)`);
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (temporaryStaffEmail) {
      const prisma = new PrismaClient();
      await prisma.staff.delete({ where: { email: temporaryStaffEmail } }).catch(() => undefined);
      await prisma.$disconnect();
    }
  });
