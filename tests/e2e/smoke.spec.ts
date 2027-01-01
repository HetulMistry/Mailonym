import { expect, test } from "@playwright/test";

test("embedded web application and API are available", async ({
  page,
  request,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Every address. One inbox." }),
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
  await expect(page.getByRole("status")).toBeEmpty();
  await page.getByRole("link", { name: "Aliases", exact: true }).click();
  await expect(page).toHaveURL(/#aliases$/);
  await page.keyboard.press("Tab");
  const shop = page.getByRole("switch", { name: "shop@alias.example" });
  await expect(shop).toBeFocused();
  await page.keyboard.press("Space");
  await expect(shop).not.toBeChecked();
  await expect(page.getByText("2 active aliases")).toBeVisible();
  await page.getByText("shop@alias.example").click();
  await expect(shop).toBeChecked();
  await page.getByText("Can I use Mailonym for my email today?").click();
  await expect(page.getByText(/Not yet. You can run/)).toBeVisible();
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
  await expect(page.getByRole("link", { name: "Inbox" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await menu.click();
  await page.getByRole("link", { name: "FAQ" }).click();
  await expect(page).toHaveURL(/#faq$/);
  await expect(page.getByRole("navigation")).toBeHidden();
  await expect(page.getByRole("heading", { name: "FAQ" })).toBeInViewport();
});

test("the saved theme applies under the server's content policy", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("mailonym-theme", "dark"));
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("visitors can work the sample inbox by keyboard and collect a stamp", async ({
  page,
}) => {
  await page.goto("/");
  const inbox = page.getByRole("region", { name: /All your mail/ });
  await inbox.getByRole("button", { name: /Tomas Reyes/ }).focus();
  await page.keyboard.press("j");
  await expect(
    inbox.getByRole("button", { name: /Priya Nair/ }),
  ).toBeFocused();
  await page.keyboard.press("e");
  await expect(inbox.getByRole("listitem")).toHaveCount(5);
  await page.keyboard.press("z");
  await expect(inbox.getByRole("listitem")).toHaveCount(6);
  await page.getByRole("button", { name: "Open album" }).click();
  const album = page.getByRole("dialog", { name: "Stamp album" });
  await expect(album.getByText("Found", { exact: true })).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(album).toBeHidden();
});

test("small screens switch between the message list and a message", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBe(375);
  const row = page.getByRole("button", { name: /Harbour Supply/ });
  await row.click();
  await expect(row).toBeHidden();
  const back = page.getByRole("button", { name: "Back to messages" });
  await expect(back).toBeFocused();
  await back.click();
  await expect(row).toBeFocused();
});

test("production leaves out the component preview", async ({ page }) => {
  await page.goto("/components");
  await expect(page.getByText("Page not found.")).toBeVisible();
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Components" })).toHaveCount(0);
});
