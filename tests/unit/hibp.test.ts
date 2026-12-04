import { describe, expect, it } from "vitest";
import { checkPwnedPassword, findSuffixCount, sha1Parts } from "../../src/lib/security/hibp";

describe("HIBP k-anonymity", () => {
  it("splits SHA-1 into a 5-char prefix and 35-char suffix", () => {
    // SHA-1("password") = 5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8
    const { prefix, suffix } = sha1Parts("password");
    expect(prefix).toBe("5BAA6");
    expect(suffix).toBe("1E4C9B93F3F0682250B6CF8331B7EE68FD8");
  });

  it("only sends the 5-character prefix, never the password or full hash", async () => {
    const seen: string[] = [];
    const fakeFetch = (async (url: string, init?: RequestInit) => {
      seen.push(url, JSON.stringify(init?.headers ?? {}), String(init?.body ?? ""));
      return new Response("1E4C9B93F3F0682250B6CF8331B7EE68FD8:9659365\r\nAAAAABBBBBCCCCCDDDDDEEEEEFFFFF00000:0", { status: 200 });
    }) as unknown as typeof fetch;
    const r = await checkPwnedPassword("password", { fetchImpl: fakeFetch });
    expect(r).toEqual({ pwned: true, count: 9659365, checked: true });
    const sent = seen.join(" ");
    expect(sent).toContain("/range/5BAA6");
    expect(sent).not.toContain("1E4C9B93F3F0682250B6CF8331B7EE68FD8");
    expect(sent).toContain("Add-Padding");

    // A distinctive password must not appear anywhere in what is sent.
    seen.length = 0;
    const secret = "Violet-Harbor-Tractor-Ninety";
    await checkPwnedPassword(secret, { fetchImpl: fakeFetch });
    const sent2 = seen.join(" ");
    expect(sent2).not.toContain(secret);
    expect(seen[0]).toMatch(/\/range\/[0-9A-F]{5}$/);
  });

  it("treats padding rows (count 0) as not pwned", () => {
    expect(findSuffixCount("ABC:0\nDEF:3", "ABC")).toBe(0);
    expect(findSuffixCount("ABC:0\nDEF:3", "DEF")).toBe(3);
  });

  it("fails open with checked:false when the API is unreachable", async () => {
    const boom = (async () => { throw new Error("network"); }) as unknown as typeof fetch;
    expect(await checkPwnedPassword("x", { fetchImpl: boom })).toEqual({ pwned: false, count: 0, checked: false });
  });
});
