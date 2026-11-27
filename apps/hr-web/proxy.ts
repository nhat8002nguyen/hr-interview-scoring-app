import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_COOKIE_NAME } from "@/lib/auth/constants";

const PUBLIC_PREFIXES = ["/sign-in", "/sign-up", "/api", "/_next"];
const PUBLIC_EXACT = ["/favicon.ico", "/technical-notes-agent.pdf"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    PUBLIC_PREFIXES.some((prefix) => pathname.startsWith(prefix)) ||
    PUBLIC_EXACT.includes(pathname)
  ) {
    return NextResponse.next();
  }

  if (!request.cookies.has(ACCESS_COOKIE_NAME)) {
    return NextResponse.redirect(new URL("/sign-in", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next|sign-in|sign-up|favicon.ico|technical-notes-agent\\.pdf).*)"],
};
