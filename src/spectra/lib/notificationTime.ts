/**
 * Date labels for notifications, always from the stored timestamp.
 * Groups are calendar days in the viewer's time zone, newest first.
 */

const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export function dayKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** { label: "Today" | "Yesterday" | weekday, date: "4 December 2026" } */
export function dayHeading(d: Date, now = new Date()) {
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const label = sameDay(d, now)
    ? "Today"
    : sameDay(d, yesterday)
      ? "Yesterday"
      : d.toLocaleDateString(undefined, { weekday: "long" });
  const date = d.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
  return { label, date };
}

/** "5:21 PM" in the viewer's locale. */
export function timeLabel(d: Date) {
  return d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

/** Short relative time for the last 24 hours ("just now", "12m ago", "3h ago"); null otherwise. */
export function relativeLabel(d: Date, now = new Date()) {
  const mins = Math.floor((now.getTime() - d.getTime()) / 60_000);
  if (mins < 0) return "just now";
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  return hours < 24 ? `${hours}h ago` : null;
}

/** Full timestamp for tooltips and screen readers: "Friday, 4 December 2026 at 5:21 PM". */
export function fullTimestamp(d: Date) {
  return d.toLocaleString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" });
}

export function groupByDay<T extends { createdAt: string }>(items: T[], now = new Date()) {
  const sorted = [...items].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const groups: Array<{ key: string; label: string; date: string; items: T[] }> = [];
  for (const item of sorted) {
    const d = new Date(item.createdAt);
    const key = dayKey(d);
    let g = groups.at(-1);
    if (!g || g.key !== key) {
      g = { key, ...dayHeading(d, now), items: [] };
      groups.push(g);
    }
    g.items.push(item);
  }
  return groups;
}
