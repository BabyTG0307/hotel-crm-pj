import authMiddleware, { type NextRequestWithAuth } from "next-auth/middleware";

export function proxy(request: NextRequestWithAuth) {
  return authMiddleware(request);
}

export const config = {
  matcher: ["/((?!login|api/auth|api/health|_next/static|_next/image|favicon.ico).*)"],
};
