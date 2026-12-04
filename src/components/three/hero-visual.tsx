"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

const HeroScene = dynamic(() => import("./hero-scene"), { ssr: false, loading: () => <StaticHero /> });

/** Lightweight SVG composition used when WebGL is unavailable, on reduced motion, or while loading. */
export function StaticHero() {
  return (
    <svg viewBox="0 0 400 400" className="h-full w-full" aria-hidden>
      <defs>
        <linearGradient id="vb" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#ff4f9a" /><stop offset="1" stopColor="#c23a7c" /></linearGradient>
        <linearGradient id="sb" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#7b7bff" /><stop offset="1" stopColor="#4343e0" /></linearGradient>
      </defs>
      <g transform="rotate(-6 120 200)">
        <rect x="60" y="90" width="120" height="210" rx="18" fill="url(#vb)" />
        <rect x="70" y="100" width="100" height="190" rx="10" fill="#2a1240" />
        <path d="M108 175 L142 195 L108 215 Z" fill="#fff" />
      </g>
      <g>
        <rect x="200" y="70" width="160" height="96" rx="48" fill="url(#sb)" />
        <path d="M232 160 L222 192 L254 164 Z" fill="#4343e0" />
        <circle cx="244" cy="118" r="8" fill="#fff" /><circle cx="280" cy="118" r="8" fill="#fff" /><circle cx="316" cy="118" r="8" fill="#fff" />
      </g>
      <g transform="translate(285 285)">
        <ellipse rx="70" ry="30" fill="none" stroke="#2fd6a6" strokeWidth="7" />
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i / 8) * Math.PI * 2;
          return <circle key={i} cx={Math.cos(a) * 70} cy={Math.sin(a) * 30} r={i % 3 === 0 ? 11 : 8} fill={i % 3 === 0 ? "#fff" : "#2fd6a6"} />;
        })}
      </g>
    </svg>
  );
}

function webglAvailable() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export function HeroVisual() {
  const [mode, setMode] = useState<"static" | "3d">("static");
  const [paused, setPaused] = useState(false);
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const lowEnd = (navigator as Navigator & { deviceMemory?: number }).deviceMemory !== undefined
      && (navigator as Navigator & { deviceMemory?: number }).deviceMemory! < 4;
    if (webglAvailable() && !reduce.matches && !lowEnd) setMode("3d");
    const onChange = () => setMode(reduce.matches ? "static" : webglAvailable() ? "3d" : "static");
    reduce.addEventListener("change", onChange);

    // Stop rendering when off-screen or the tab is hidden (saves battery/GPU).
    const io = new IntersectionObserver(([e]) => setPaused(!e?.isIntersecting));
    if (host.current) io.observe(host.current);
    const vis = () => setPaused(document.hidden);
    document.addEventListener("visibilitychange", vis);
    return () => {
      reduce.removeEventListener("change", onChange);
      io.disconnect();
      document.removeEventListener("visibilitychange", vis);
    };
  }, []);

  return <div ref={host} className="h-full w-full">{mode === "3d" ? <HeroScene paused={paused} /> : <StaticHero />}</div>;
}
