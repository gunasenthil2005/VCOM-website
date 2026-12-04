import { BadgeCheck } from "lucide-react";
import { cn } from "@/spectra/lib/utils";
import { SmartImage } from "./SmartImage";

interface AvatarProps {
  src: string;
  alt: string;
  size?: number;
  ring?: boolean;
  verified?: boolean;
  className?: string;
}

export function Avatar({ src, alt, size = 32, ring = false, verified = false, className }: AvatarProps) {
  return (
    <span
      className={cn("relative inline-flex shrink-0", className)}
      style={{ width: size, height: size }}
    >
      <span
        className={cn(
          "block h-full w-full overflow-hidden rounded-full bg-ink-700",
          ring && "p-[2px] bg-[linear-gradient(135deg,#9b5cff,#3b82f6,#ec4899)]"
        )}
      >
        <SmartImage
          src={src}
          alt={alt}
          className={cn("h-full w-full rounded-full object-cover", ring && "border-2 border-ink-900")}
        />
      </span>
      {verified && (
        <BadgeCheck
          aria-label="Verified"
          className="absolute -bottom-0.5 -right-0.5 rounded-full bg-ink-900 text-accent-soft"
          style={{ width: Math.max(12, size * 0.38), height: Math.max(12, size * 0.38) }}
        />
      )}
    </span>
  );
}
