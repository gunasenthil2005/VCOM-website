import "server-only";
import type { NextRequest } from "next/server";

/** Client IP as seen by Vercel's edge (x-forwarded-for first hop). */
export function clientIp(req: NextRequest | Request): string | null {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0]!.trim();
  return req.headers.get("x-real-ip");
}

/** Truncate an IP for storage: IPv4 -> /24, IPv6 -> /48. Raw IPs are not stored. */
export function ipPrefix(ip: string | null): string | null {
  if (!ip) return null;
  if (ip.includes(".")) return ip.split(".").slice(0, 3).join(".") + ".0/24";
  if (ip.includes(":")) return ip.split(":").slice(0, 3).join(":") + "::/48";
  return null;
}

export function userAgent(req: NextRequest | Request): string | null {
  return req.headers.get("user-agent")?.slice(0, 300) ?? null;
}

/** Coarse, dependency-free UA parsing for the "active sessions" list. */
export function parseDevice(ua: string | null): { browser: string; os: string; type: string } {
  const s = ua ?? "";
  const browser = /Edg\//.test(s) ? "Edge" : /OPR\//.test(s) ? "Opera" : /Firefox\//.test(s) ? "Firefox"
    : /Chrome\//.test(s) ? "Chrome" : /Safari\//.test(s) ? "Safari" : "Unknown browser";
  const os = /Windows/.test(s) ? "Windows" : /Android/.test(s) ? "Android" : /iPhone|iPad|iOS/.test(s) ? "iOS"
    : /Mac OS X/.test(s) ? "macOS" : /Linux/.test(s) ? "Linux" : "Unknown OS";
  const type = /Mobile|Android|iPhone/.test(s) ? "mobile" : /iPad|Tablet/.test(s) ? "tablet" : "desktop";
  return { browser, os, type };
}
