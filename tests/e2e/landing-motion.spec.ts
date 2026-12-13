import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.route("**/api/v1/version", (route) =>
    route.fulfill({ json: { version: "demo" } }),
  );
});

test("envelopes and active routes loop while visible and share a pause control", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 1280, height: 1024 });
  await page.goto("/");
  const demo = page.getByRole("region", { name: "How it works" });
  const shop = demo.getByRole("switch", { name: "shop@alias.example" });
  const running = (selector: string) => () =>
    page
      .locator(selector)
      .evaluateAll(
        (nodes) =>
          nodes.filter((node) =>
            node
              .getAnimations()
              .some(
                (animation) =>
                  animation.playState === "running" &&
                  animation.effect?.getTiming().iterations === Infinity,
              ),
          ).length,
      );
  const activeRoutes = running(".routes path");
  const letters = running(".flight use");

  await expect.poll(letters).toBe(2);
  await expect.poll(activeRoutes).toBe(3);
  await page.getByRole("button", { name: "Pause animations" }).press("Space");
  await expect.poll(letters).toBe(0);
  await expect.poll(activeRoutes).toBe(0);
  await shop.press("Space");
  await expect(shop).not.toBeChecked();
  await page.getByRole("button", { name: "Resume animations" }).press("Enter");
  await expect.poll(letters).toBe(2);
  await expect.poll(activeRoutes).toBe(2);
  await shop.press("Space");
  await expect.poll(activeRoutes).toBe(3);
  await expect(shop).toBeFocused();
  await expect(demo.getByText("3 active aliases")).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 480 });
  await page.getByRole("link", { name: "Try the demo" }).click();
  await expect.poll(letters).toBe(0);
  await expect.poll(activeRoutes).toBe(3);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator(".flight")).toHaveCount(0);
  await expect.poll(activeRoutes).toBe(0);
  await expect(demo.locator(".routes g")).toHaveCount(3);
});

test("reduced motion keeps the hero, demo and FAQ immediately usable", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  const animations = () => page.evaluate(() => document.getAnimations().length);
  await expect(page.getByRole("heading", { level: 1 })).toHaveCSS(
    "opacity",
    "1",
  );
  expect(await animations()).toBe(0);
  await expect(
    page.getByRole("button", { name: "Pause animations" }),
  ).toHaveCount(0);
  await page.getByRole("link", { name: "Try the demo" }).click();
  await page.getByRole("switch").first().press("Space");
  await expect(page.getByText("2 active aliases")).toBeVisible();
  await expect(page.getByRole("listitem")).toHaveCount(2);
  await page.getByRole("button", { name: "Hide preview" }).press("Space");
  await expect(page.getByText("Sample messages")).toBeHidden();
  await page.getByRole("button", { name: "Preview inbox" }).press("Enter");
  await expect(page.getByRole("listitem")).toHaveCount(2);
  expect(await animations()).toBe(0);
  await page.getByText("What is an email alias?").press("Enter");
  await expect(page.getByText(/An alias is a second address/)).toBeVisible();
  expect(await animations()).toBe(0);
});
