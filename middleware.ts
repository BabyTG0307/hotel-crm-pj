import authMiddleware, { type NextRequestWithAuth } from "next-auth/middleware";

// OpenNext Cloudflare does not yet support the Node.js runtime used by the
// Next.js 16 `proxy.ts` convention. Keeping this compatibility middleware on
// the Edge runtime preserves the redirect guard; every API route also performs
// its own session and RBAC check.
export function middleware(request: NextRequestWithAuth) {
  return authMiddleware(request);
}

export const config = {
  matcher: ["/((?!login|api/auth|api/health|_next/static|_next/image|favicon.ico).*)"],
};
