import {
  PawPrint, HeartPulse, Cpu, Sparkles, Code2, GraduationCap, Briefcase, Atom, Popcorn, Clapperboard, Gamepad2,
  Trophy, Dumbbell, ChefHat, Plane, Camera, Palette, Music, Wallet, Rocket, Sun, Newspaper, Sprout, MessagesSquare,
  Hash, type LucideIcon,
} from "lucide-react";

/** Explicit map (tree-shakeable) from stored icon names to components. */
const ICONS: Record<string, LucideIcon> = {
  PawPrint, HeartPulse, Cpu, Sparkles, Code2, GraduationCap, Briefcase, Atom, Popcorn, Clapperboard, Gamepad2,
  Trophy, Dumbbell, ChefHat, Plane, Camera, Palette, Music, Wallet, Rocket, Sun, Newspaper, Sprout, MessagesSquare,
};

export function CategoryIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICONS[name] ?? Hash;
  return <Icon className={className} aria-hidden />;
}
