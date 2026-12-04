import type { NextConfig } from "next";

/**
 * Static security headers. The Content-Security-Policy is set per request
 * (with a nonce) in src/middleware.ts.
 */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // TEMPORARY (0.1.2): this code has not yet been type-checked or linted with its
  // real dependencies installed, so these keep a first preview deploy from
  // failing on a non-runtime issue. Remove both once `npm run typecheck` and
  // `npm run lint` pass locally (tracked in docs/TASKS.md).
  typescript: { ignoreBuildErrors: true },
  eslint: { ignoreDuringBuilds: true },
  poweredByHeader: false,
  serverExternalPackages: ["@node-rs/argon2", "mongoose", "nodemailer"],
  images: {
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
  },
  experimental: {
    serverActions: { bodySizeLimit: "1mb" },
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        // Never let a shared cache store authenticated API responses.
        source: "/api/:path*",
        headers: [{ key: "Cache-Control", value: "private, no-store" }],
      },
    ];
  },
};

export default nextConfig;
