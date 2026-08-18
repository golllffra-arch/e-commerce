import { NextRequest, NextResponse } from "next/server";
import { verifySession } from "@/lib/auth";

const ADMIN_PATHS = ["/admin"];
const ACCOUNT_PATHS = ["/account"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get("session")?.value;
  const session = token ? await verifySession(token) : null;

  const needsAdmin = ADMIN_PATHS.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );
  const needsAccount = ACCOUNT_PATHS.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );

  if (needsAccount && !session) {
    const url = new URL("/account/login", request.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (needsAdmin && !session) {
    const url = new URL("/account/login", request.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (needsAdmin && session && session.role !== "ADMIN") {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/account/:path*"],
};
