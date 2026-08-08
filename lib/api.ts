import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions, type StaffRole } from "@/lib/auth";
import { ValidationError } from "@/lib/errors";
import { hasRequiredRole } from "@/lib/permissions";

export { ValidationError } from "@/lib/errors";

export async function requireApiSession(roles?: StaffRole[]) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  if (!hasRequiredRole(session.user.role, roles)) {
    return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }
  return { session };
}

export function apiError(error: unknown) {
  if (error instanceof ValidationError) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  console.error(error);
  return NextResponse.json({ error: "Internal server error" }, { status: 500 });
}

export function parsePagination(searchParams: URLSearchParams) {
  const rawPage = Number(searchParams.get("page") ?? 1);
  const rawPageSize = Number(searchParams.get("pageSize") ?? 20);
  if (!Number.isInteger(rawPage) || rawPage < 1) throw new ValidationError("page must be a positive integer");
  if (!Number.isInteger(rawPageSize) || rawPageSize < 1 || rawPageSize > 100) {
    throw new ValidationError("pageSize must be between 1 and 100");
  }
  return { page: rawPage, pageSize: rawPageSize };
}

export function parseId(value: string, field = "id") {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) throw new ValidationError(`${field} must be a positive integer`);
  return id;
}
