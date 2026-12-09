import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { ROUTES } from "@/constants";

const PROTECTED_PREFIXES = [
  ROUTES.DASHBOARD.ROOT,
  ROUTES.AUTH.FIRST_LOGIN_SETUP,
  ROUTES.AUTH.CHANGE_PASSWORD,
];

const REFRESH_COOKIE_NAME = "refresh_token";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSession = Boolean(request.cookies.get(REFRESH_COOKIE_NAME)?.value);

  const isGuestOnly =
    pathname === ROUTES.HOME || pathname.startsWith(ROUTES.AUTH.LOGIN);
  const isProtected = PROTECTED_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix),
  );

  if (isProtected && !hasSession) {
    const loginUrl = new URL(ROUTES.AUTH.LOGIN, request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isGuestOnly && hasSession) {
    return NextResponse.redirect(new URL(ROUTES.DASHBOARD.ROOT, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/dashboard/:path*",
    "/first-login-setup",
    "/change-password",
    "/login",
  ],
};
