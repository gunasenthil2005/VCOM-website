"use client";

import { useState } from "react";
import { cn } from "@/spectra/lib/utils";

interface SmartImageProps {
  src: string;
  alt: string;
  className?: string;
  /** Gradient shown if the image fails to load (e.g. offline demo) */
  fallbackFrom?: string;
  fallbackTo?: string;
}

/**
 * Plain <img> with a graceful gradient fallback, so a flaky network never shows
 * a broken-image icon during a client demo.
 */
export function SmartImage({ src, alt, className, fallbackFrom = "#2e1065", fallbackTo = "#0b0a10" }: SmartImageProps) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={className}
        style={{ backgroundImage: `linear-gradient(135deg, ${fallbackFrom}, ${fallbackTo})` }}
      />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      draggable={false}
      onLoad={() => setLoaded(true)}
      onError={() => setFailed(true)}
      className={cn(className, "transition-opacity duration-500", loaded ? "opacity-100" : "opacity-0")}
    />
  );
}
