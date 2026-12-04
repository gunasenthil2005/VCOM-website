"use client";

import { motion, type HTMLMotionProps } from "framer-motion";
import { forwardRef } from "react";
import { cn } from "@/spectra/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "glass";
type Size = "sm" | "md" | "lg";

interface ButtonProps extends HTMLMotionProps<"button"> {
  variant?: Variant;
  size?: Size;
}

const variants: Record<Variant, string> = {
  primary:
    "bg-brand text-white shadow-[0_8px_30px_-8px_rgba(155,92,255,0.7)] hover:shadow-[0_10px_40px_-6px_rgba(155,92,255,0.9)] disabled:opacity-40 disabled:shadow-none",
  secondary: "bg-white/[0.06] text-white ring-1 ring-white/10 hover:bg-white/[0.1] hover:ring-white/20",
  ghost: "text-white/70 hover:text-white hover:bg-white/[0.06]",
  glass: "glass text-white ring-1 ring-white/15 hover:ring-white/30",
};

const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-xs gap-1.5",
  md: "h-10 px-4 text-sm gap-2",
  lg: "h-12 px-6 text-[15px] gap-2.5",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", className, disabled, ...props },
  ref
) {
  return (
    <motion.button
      ref={ref}
      whileTap={disabled ? undefined : { scale: 0.96 }}
      disabled={disabled}
      className={cn(
        "inline-flex select-none items-center justify-center rounded-full font-semibold transition-[background,box-shadow,color,opacity] duration-200 disabled:cursor-not-allowed",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
});
