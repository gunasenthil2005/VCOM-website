"use client";

import { useEffect, useRef } from "react";
import { CAPTCHA_ENABLED } from "@/lib/security/captcha-flag";

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: Record<string, unknown>) => string;
      reset: (id?: string) => void;
      remove: (id: string) => void;
    };
  }
}

const SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let loader: Promise<void> | null = null;

function loadScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  loader ??= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SRC;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      loader = null;
      reject(new Error("turnstile"));
    };
    document.head.appendChild(s);
  });
  return loader;
}

/**
 * Cloudflare Turnstile widget. The token is single-use: pass a new `resetKey`
 * after each submission so a fresh token is issued. Verified server-side only.
 */
export function Turnstile({ action, onToken, resetKey = 0 }: { action: string; onToken: (t: string | null) => void; resetKey?: number }) {
  const el = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  const cb = useRef(onToken);
  cb.current = onToken;

  const siteKey = CAPTCHA_ENABLED ? process.env.NEXT_PUBLIC_CAPTCHA_SITE_KEY : undefined;

  useEffect(() => {
    if (!siteKey) return; // not configured (e.g. a preview deploy without settings)
    let cancelled = false;
    loadScript()
      .then(() => {
        if (cancelled || !el.current || !window.turnstile) return;
        widget.current = window.turnstile.render(el.current, {
          sitekey: siteKey,
          action,
          theme: "auto",
          "refresh-expired": "auto",
          callback: (t: string) => cb.current(t),
          "expired-callback": () => cb.current(null),
          "error-callback": () => cb.current(null),
        });
      })
      .catch(() => cb.current(null));
    return () => {
      cancelled = true;
      if (widget.current && window.turnstile) window.turnstile.remove(widget.current);
      widget.current = null;
    };
  }, [action, siteKey]);

  useEffect(() => {
    if (resetKey && widget.current && window.turnstile) {
      cb.current(null);
      window.turnstile.reset(widget.current);
    }
  }, [resetKey]);

  if (!CAPTCHA_ENABLED) return null; // switched off — see lib/security/captcha-flag.ts
  if (!siteKey) {
    return <p className="rounded-[var(--radius-control)] p-4 text-sm text-[var(--fg-muted)] ring-1 ring-[var(--line)]">Human verification appears here once it's configured.</p>;
  }
  return <div ref={el} className="min-h-[65px]" aria-label="Human verification" />;
}
