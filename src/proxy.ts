import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";
import { safeRedirectPath } from "@/lib/auth/redirect";

const PUBLIC_PATHS = new Set(["/login", "/akses-ditolak"]);

function isPublicPath(pathname: string) {
  return [...PUBLIC_PATHS].some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

function withCookies(target: NextResponse, source: NextResponse) {
  source.cookies.getAll().forEach((cookie) => target.cookies.set(cookie));
  return target;
}

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // Diteruskan ke layout server untuk pengecekan permission per-route.
  request.headers.set("x-jams-pathname", pathname);

  const { response, user } = await updateSession(request);

  if (isPublicPath(pathname)) {
    if (user && pathname === "/login") {
      const requested = safeRedirectPath(
        request.nextUrl.searchParams.get("next"),
      );
      const url = request.nextUrl.clone();
      url.pathname =
        requested && requested !== "/login" ? requested : "/";
      url.search = "";
      return withCookies(NextResponse.redirect(url), response);
    }

    return response;
  }

  if (!user) {
    const url = request.nextUrl.clone();
    const next = `${pathname}${request.nextUrl.search}`;
    url.pathname = "/login";
    url.search = "";
    if (next !== "/") url.searchParams.set("next", next);
    return withCookies(NextResponse.redirect(url), response);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|.*\\..*).*)",
  ],
};
