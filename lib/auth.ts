import type { AuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import type { StaffRole } from "@/lib/permissions";
import { safeAudit } from "@/lib/audit";

export type { StaffRole } from "@/lib/permissions";

export const authOptions: AuthOptions = {
  secret: process.env.NEXTAUTH_SECRET,
  pages: { signIn: "/login" },
  providers: [
    CredentialsProvider({
      name: "Staff Login",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, request) {
        const email = credentials?.email?.trim().toLowerCase();
        if (!email || !credentials?.password) return null;

        const staff = await prisma.staff.findUnique({ where: { email } });
        const ipAddress = request.headers?.["x-forwarded-for"] ?? request.headers?.["x-real-ip"] ?? null;
        if (!staff) {
          await safeAudit({ action: "login.failed", entityType: "auth", details: { email, reason: "unknown_account" }, ipAddress });
          return null;
        }
        if (!staff.isActive) {
          await safeAudit({ staffId: staff.id, action: "login.blocked", entityType: "auth", details: { reason: "inactive" }, ipAddress });
          return null;
        }
        if (staff.lockedUntil && staff.lockedUntil > new Date()) {
          await safeAudit({ staffId: staff.id, action: "login.blocked", entityType: "auth", details: { reason: "locked" }, ipAddress });
          return null;
        }
        if (!(await bcrypt.compare(credentials.password, staff.passwordHash))) {
          const attempts = staff.failedLoginAttempts + 1;
          const lockedUntil = attempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000) : null;
          await prisma.staff.update({ where: { id: staff.id }, data: { failedLoginAttempts: attempts, lockedUntil, updatedAt: new Date() } });
          await safeAudit({ staffId: staff.id, action: "login.failed", entityType: "auth", details: { attempts, locked: Boolean(lockedUntil) }, ipAddress });
          return null;
        }

        await prisma.staff.update({ where: { id: staff.id }, data: { failedLoginAttempts: 0, lockedUntil: null, updatedAt: new Date() } });
        await safeAudit({ staffId: staff.id, action: "login.succeeded", entityType: "auth", ipAddress });

        return {
          id: String(staff.id),
          name: staff.name,
          email: staff.email,
          role: staff.role as StaffRole,
        };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) token.role = user.role;
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub ?? "";
        session.user.role = token.role;
      }
      return session;
    },
  },
  jwt: { maxAge: 8 * 60 * 60 },
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 },
};
