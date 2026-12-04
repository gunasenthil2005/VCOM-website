import { Bell, Compass, Home, SquarePlus, User, type LucideIcon } from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { label: "Home", href: "/home", icon: Home },
  { label: "Explore", href: "/explore", icon: Compass },
  { label: "Upload", href: "/upload", icon: SquarePlus },
  { label: "Notifications", href: "/notifications", icon: Bell },
  { label: "Profile", href: "/profile", icon: User },
];

export function isActive(pathname: string, href: string): boolean {
  if (href === "/home") return pathname === "/home" || pathname.startsWith("/category");
  return pathname === href || pathname.startsWith(`${href}/`);
}
