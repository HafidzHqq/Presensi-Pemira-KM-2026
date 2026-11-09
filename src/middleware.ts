import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "presensi-mahasiswa-itera-super-secure-jwt-key-2026"
);

const COOKIE_NAME = "presensi_admin_token";

/**
 * Aset statis di folder `public/` juga melewati middleware, jadi ekstensinya
 * harus diizinkan eksplisit. Tanpa ini logo `.jpeg` ikut ter-redirect ke /login.
 */
const STATIC_ASSET_RE =
  /\.(?:png|jpe?g|gif|webp|avif|svg|ico|bmp|txt|xml|json|webmanifest|css|js|mjs|map|woff2?|ttf|otf|eot|mp4|webm|pdf)$/i;

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow static files, api auth, public image, and public monitor screen
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api/auth/login") ||
    pathname.startsWith("/monitor") ||
    pathname.startsWith("/api/monitor") ||
    pathname.startsWith("/favicon.ico") ||
    STATIC_ASSET_RE.test(pathname)
  ) {
    return NextResponse.next();
  }

  const token = request.cookies.get(COOKIE_NAME)?.value;
  let isAuthenticated = false;

  if (token) {
    try {
      await jwtVerify(token, JWT_SECRET);
      isAuthenticated = true;
    } catch {
      isAuthenticated = false;
    }
  }

  // If user is on /login
  if (pathname === "/login") {
    if (isAuthenticated) {
      return NextResponse.redirect(new URL("/", request.url));
    }
    return NextResponse.next();
  }

  // For protected API endpoints
  if (pathname.startsWith("/api/")) {
    if (!isAuthenticated) {
      return NextResponse.json(
        { error: "Akses ditolak. Sesi autentikasi tidak valid." },
        { status: 401 }
      );
    }
    return NextResponse.next();
  }

  // For all other pages (protected by default)
  if (!isAuthenticated) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("from", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
