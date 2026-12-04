import { expect, test } from "@playwright/test";

/**
 * Browser tests. Requires a running app (npm run dev) connected to a DEV
 * database with Turnstile TEST keys and DEV_OTP_CONSOLE=true.
 */

test.describe("landing", () => {
  test("renders hero, CTAs and footer links", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Find your people.");
    await expect(page.getByRole("link", { name: "Create your account" }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: "Privacy Policy" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Terms of Service" })).toBeVisible();
  });

  test("feature preview tabs are keyboard operable", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("tab", { name: "Discuss" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("tab", { name: "Discuss" })).toHaveAttribute("aria-selected", "true");
  });

  test("reduced motion falls back to the static hero", async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: "reduce" });
    const page = await ctx.newPage();
    await page.goto("/");
    await expect(page.locator("canvas")).toHaveCount(0);
    await ctx.close();
  });
});

test.describe("authentication UI", () => {
  test("protected pages redirect to sign in", async ({ page }) => {
    await page.goto("/home");
    await expect(page).toHaveURL(/\/auth\/login\?next=%2Fhome/);
  });

  test("login form labels, password toggle and forgot link", async ({ page }) => {
    await page.goto("/auth/login");
    const pw = page.getByLabel("Password", { exact: true });
    await pw.fill("secret value here");
    await expect(pw).toHaveAttribute("type", "password");
    await page.getByRole("button", { name: "Show password" }).click();
    await expect(pw).toHaveAttribute("type", "text");
    await expect(page.getByRole("link", { name: "Forgot password?" })).toBeVisible();
  });

  test("register shows inline validation", async ({ page }) => {
    await page.goto("/auth/register");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByText("Enter your name.")).toBeVisible();
  });

  test("cross-site POST to the API is rejected", async ({ request }) => {
    const r = await request.post("/api/auth/login", { headers: { Origin: "https://evil.example" }, data: {} });
    expect(r.status()).toBe(403);
  });
});
