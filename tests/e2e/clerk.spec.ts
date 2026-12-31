import { expect, test } from "@playwright/test";

for (const width of [390, 1280]) {
  test(`Clerk failure remains recoverable at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.route("**/api/v1/auth/providers", route => route.fulfill({ json: {
      email: true, google: true,
      clerkPublishableKey: `pk_test_${Buffer.from("fixture.clerk.accounts.dev$").toString("base64")}`,
    } }));
    await page.route("**/api/v1/auth/session", route => route.fulfill({ status: 401 }));
    await page.route("https://fixture.clerk.accounts.dev/**", route => route.abort());
    await page.goto("/login");
    const google = page.getByRole("button", { name: "Continue with Google" });
    await expect(google).toBeEnabled();
    await google.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("status")).toContainText("Google sign-in could not be started");
    await expect(google).toBeEnabled();
    await expect(google).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}
