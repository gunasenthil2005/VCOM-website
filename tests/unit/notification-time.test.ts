import { describe, expect, it } from "vitest";
import { dayHeading, groupByDay, relativeLabel } from "@/spectra/lib/notificationTime";

const now = new Date(2026, 11, 4, 17, 30); // Fri 4 Dec 2026, 5:30 PM local

describe("notification dates", () => {
  it("labels today and yesterday, otherwise the weekday — always with the real date and year", () => {
    expect(dayHeading(new Date(2026, 11, 4, 9, 0), now).label).toBe("Today");
    expect(dayHeading(new Date(2026, 11, 3, 23, 59), now).label).toBe("Yesterday");
    const older = dayHeading(new Date(2025, 0, 15, 8, 0), now);
    expect(older.label).toBe(new Date(2025, 0, 15).toLocaleDateString(undefined, { weekday: "long" }));
    expect(older.date).toContain("2025");
    expect(older.label).not.toBe("Earlier");
  });

  it("groups by calendar day, newest first, keeping stored order inside a day", () => {
    const items = [
      { id: "a", createdAt: new Date(2026, 11, 2, 10).toISOString() },
      { id: "b", createdAt: new Date(2026, 11, 4, 16).toISOString() },
      { id: "c", createdAt: new Date(2026, 11, 4, 9).toISOString() },
      { id: "d", createdAt: new Date(2026, 11, 3, 12).toISOString() },
    ];
    const groups = groupByDay(items, now);
    expect(groups.map((g) => g.label).slice(0, 2)).toEqual(["Today", "Yesterday"]);
    expect(groups.map((g) => g.items.map((i) => i.id))).toEqual([["b", "c"], ["d"], ["a"]]);
  });

  it("gives a relative time only within 24 hours", () => {
    expect(relativeLabel(new Date(now.getTime() - 20_000), now)).toBe("just now");
    expect(relativeLabel(new Date(now.getTime() - 12 * 60_000), now)).toBe("12m ago");
    expect(relativeLabel(new Date(now.getTime() - 3 * 3600_000), now)).toBe("3h ago");
    expect(relativeLabel(new Date(now.getTime() - 30 * 3600_000), now)).toBeNull();
  });
});
