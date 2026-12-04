import { NextResponse, type NextRequest } from "next/server";

/**
 * Edge middleware (no database access here):
 *  1. CSRF defence for state-changing API calls: the Origin (or Referer) must
 *     match this site, and the custom header "X-VCOM-Request: 1" must be present
 *     (forces a CORS preflight that other origins cannot pass). Session cookies
 *     are also SameSite=Lax.
 *  2. Per-request nonce-based Content-Security-Policy.
 *  3. Cheap redirect for app pages when no session cookie exists. The real
 *     session check happens server-side in every page/route (getAuth()).
 */
const SESSION_COOKIES = ["__Host-vcom_session", "vcom_session"];
const PROTECTED_PREFIXES = ["/home", "/interests", "/upload", "/category", "/account", "/discover", "/explore", "/search", "/communities", "/threads", "/create", "/notifications", "/messages", "/bookmarks", "/profile", "/settings"];
const MUTATING = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * The site's own origin(s). Behind a reverse proxy (Vercel, sandboxes, Docker)
 * nextUrl can show the internal address, so also accept the public host the
 * proxy reports in X-Forwarded-Host/Proto (falling back to Host).
 */
function siteOrigins(req: NextRequest): Set<string> {
  const out = new Set([req.nextUrl.origin]);
  const host = (req.headers.get("x-forwarded-host") ?? req.headers.get("host"))?.split(",")[0]?.trim();
  if (host) {
    const proto = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || req.nextUrl.protocol.replace(":", "");
    out.add(`${proto}://${host}`);
  }
  return out;
}

function sameOrigin(req: NextRequest): boolean {
  const expected = siteOrigins(req);
  const origin = req.headers.get("origin");
  if (origin) return expected.has(origin);
  const referer = req.headers.get("referer");
  if (referer) {
    try {
      return expected.has(new URL(referer).origin);
    } catch {
      return false;
    }
  }
  return false;
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/api/") && MUTATING.has(req.method)) {
    if (!sameOrigin(req) || req.headers.get("x-vcom-request") !== "1") {
      return NextResponse.json({ ok: false, error: { code: "forbidden", message: "Cross-site request blocked." } }, { status: 403 });
    }
  }

  if (PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    const has = SESSION_COOKIES.some((c) => req.cookies.has(c));
    if (!has) {
      const url = req.nextUrl.clone();
      url.pathname = "/auth/login";
      url.search = `?next=${encodeURIComponent(pathname)}`;
      return NextResponse.redirect(url);
    }
  }

  const nonce = btoa(crypto.randomUUID());
  const dev = process.env.NODE_ENV !== "production";
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https://challenges.cloudflare.com${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    // Spectra sample media: picsum (redirects to fastly.picsum.photos), pravatar avatars, Google sample clips.
    "img-src 'self' data: blob: https://res.cloudinary.com https://picsum.photos https://fastly.picsum.photos https://i.pravatar.cc",
    "media-src 'self' blob: https://res.cloudinary.com https://commondatastorage.googleapis.com",
    "font-src 'self' data:",
    "connect-src 'self' https://api.cloudinary.com https://challenges.cloudflare.com",
    "frame-src https://challenges.cloudflare.com",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(dev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");

  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);
  const res = NextResponse.next({ request: { headers: requestHeaders } });
  res.headers.set("Content-Security-Policy", csp);
  return res;
}

export const config = {
  matcher: [{ source: "/((?!_next/static|_next/image|favicon.ico|icons/|images/|models/|manifest.webmanifest).*)" }],
};
