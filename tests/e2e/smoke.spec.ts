import { expect, test } from "@playwright/test";

test("embedded web application and API are available", async ({
  page,
  request,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Many aliases. One inbox." }),
  ).toBeVisible();
  await expect(page.getByRole("status")).toContainText("API connected");
  for (const path of ["/health/live", "/health/ready"]) {
    expect(await (await request.get(path)).json()).toEqual({ status: "ok" });
  }
  expect((await request.get("/api/v1/unknown")).status()).toBe(404);
});

test("visitors can explore aliases and the FAQ without a working API", async ({
  page,
}) => {
  await page.route("**/api/v1/version", (route) =>
    route.fulfill({ status: 503 }),
  );
  await page.goto("/");
  await expect(page.getByRole("status")).toHaveText("API unavailable");
  await page.getByRole("link", { name: "Try the demo" }).click();
  await expect(page).toHaveURL(/#how-it-works$/);
  await page.keyboard.press("Tab");
  const shop = page.getByRole("switch", { name: "shop@alias.example" });
  await expect(shop).toBeFocused();
  await page.keyboard.press("Space");
  await expect(shop).not.toBeChecked();
  await expect(page.getByText("2 active aliases")).toBeVisible();
  await page.getByText("shop@alias.example").click();
  await expect(shop).toBeChecked();
  await page.getByText("Can I receive email with Mailonym today?").click();
  await expect(page.getByText(/No. You can run/)).toBeVisible();
});

test("mobile navigation supports Escape and section links", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.route("**/api/v1/version", (route) =>
    route.fulfill({ json: { version: "demo" } }),
  );
  await page.goto("/");
  const menu = page.getByRole("button", { name: "Open menu" });
  await menu.click();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "How it works" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await menu.click();
  await page.getByRole("link", { name: "FAQ" }).click();
  await expect(page).toHaveURL(/#faq$/);
  await expect(page.getByRole("navigation")).toBeHidden();
  await expect(page.getByRole("heading", { name: "FAQ" })).toBeInViewport();
});
