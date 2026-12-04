/**
 * Usernames that could be used to impersonate staff, system accounts or routes.
 * Matching is done on the normalized username with separators removed.
 */
const RESERVED = new Set([
  "admin", "administrator", "root", "system", "sysadmin", "support", "help", "helpdesk",
  "security", "official", "staff", "team", "moderator", "mod", "mods", "owner",
  "vcom", "vcomofficial", "vcomteam", "vcomsupport", "vcomsecurity", "vcomadmin",
  "api", "auth", "login", "logout", "register", "signup", "signin", "settings", "account",
  "explore", "search", "discover", "categories", "communities", "threads", "messages",
  "notifications", "bookmarks", "profile", "home", "dashboard", "about", "privacy", "terms",
  "null", "undefined", "anonymous", "everyone", "here", "deleted", "unknown",
]);

const IMPERSONATION_PATTERNS = [/^vcom/, /official$/, /admin/, /moderator/, /support$/];

export function isReservedUsername(normalized: string): boolean {
  const compact = normalized.replace(/[._]/g, "");
  if (RESERVED.has(compact)) return true;
  return IMPERSONATION_PATTERNS.some((p) => p.test(compact));
}
