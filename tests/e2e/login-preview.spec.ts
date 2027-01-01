import { expect, test } from "@playwright/test";

test("development sign-in preview and return flow", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Sign in to Mailonym" })).toBeVisible();
  await page.getByRole("button", { name: /Skip sign-in for development/ }).click();
  await expect(page.getByRole("heading", { name: "Inbox" })).toBeVisible();
  await expect(page.getByText("Sample mail")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Inbox" })).toBeVisible();
  await page.getByRole("button", { name: "Leave preview" }).click();
  await page.goto("/app");
  await expect(page.getByRole("heading", { name: "Sign in to Mailonym" })).toBeVisible();
});

test("the component preview shows working controls at every width", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/components");
  const alias = page.getByRole("switch", { name: "Sample alias" });
  await alias.press("Space");
  await expect(alias).not.toBeChecked();
  const email = page.getByLabel("Email address");
  const mark = page.locator("#sample-email + .field-mark");
  await email.fill("maya");
  await expect(mark).toHaveCSS("opacity", "0");
  await email.fill("maya@post.example");
  await expect(mark).toHaveCSS("opacity", "1");
  await page.getByRole("button", { name: "Show busy" }).click();
  await expect(page.getByRole("button", { name: "Sending link…" })).toBeDisabled();
  for (const width of [320, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  expect(errors).toEqual([]);
});

test.describe("workspace", () => {
  test.beforeEach(({ page }) =>
    page.addInitScript(() => sessionStorage.setItem("mailonym-development-preview", "yes")),
  );

  test("works by keyboard, and Back returns to the list", async ({ page }) => {
    await page.goto("/app");
    await expect(page.getByRole("heading", { name: "Inbox" })).toBeVisible();
    await page.keyboard.press("j");
    await page.keyboard.press("j");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { name: "Proofs for the spring catalogue" })).toBeVisible();
    await page.goBack();
    await expect(page.getByRole("heading", { name: "Proofs for the spring catalogue" })).toBeHidden();
    await page.keyboard.press("Control+k");
    await page.keyboard.type("lighthouse");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { name: "Sunday reading list" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("link", { name: /Sunday reading list/ })).toBeFocused();
  });

  test("keeps a closed draft, sends from an alias and can undo", async ({ page }) => {
    await page.goto("/app");
    await page.getByRole("button", { name: "Write" }).click();
    await expect(page.getByLabel("To", { exact: true })).toBeFocused();
    await page.getByLabel("To", { exact: true }).fill("ana@fixture.example");
    await page.getByLabel("Subject").fill("Spring order");
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Continue draft" }).click();
    const from = page.getByRole("combobox", { name: "From" });
    await from.click();
    await from.press("Escape");
    await expect(from).toHaveAttribute("aria-expanded", "false");
    await expect(page.getByRole("dialog")).toBeVisible();
    await from.fill("shop");
    await page.getByRole("option", { name: "shop@juniper.example" }).click();
    // With its menu closed, the dropdown leaves Escape to the dialog.
    await from.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
    await page.getByRole("button", { name: "Continue draft" }).click();
    await page.getByRole("button", { name: "Send" }).click();
    await page.getByRole("link", { name: "Sent" }).click();
    await expect(page.getByRole("link", { name: /Spring order/ })).toBeVisible();
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(page.getByLabel("Subject")).toHaveValue("Spring order");
  });

  test("new letters lead, and an archived one flies to the sidebar", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/app");
    const workspace = page.locator(".workspace");
    await expect(page.locator("[data-fresh]")).toHaveCount(3);
    await page.getByRole("button", { name: "Archive: Your parcel leaves today" }).press("Enter");
    await expect(page.locator(".flying-letter")).toHaveCount(1);
    await expect(page.locator(".flying-letter")).toHaveCount(0);
    await expect(page.locator("[data-fresh]")).toHaveCount(2);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.keyboard.press("z");
    await page.getByRole("button", { name: "Archive: Your parcel leaves today" }).press("Enter");
    expect(await page.locator(".flying-letter").count()).toBe(0);
    await page.getByRole("link", { name: /maya@post.example/ }).click();
    await expect(workspace).toHaveAttribute("data-ink", "madder");
  });

  test("fits a phone, with the sidebar as a drawer", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto("/app");
    await page.getByRole("button", { name: "Show sidebar" }).click();
    await page.getByRole("link", { name: "Aliases" }).click();
    await expect(page.getByRole("heading", { name: "Aliases" })).toBeVisible();
    const domain = page.getByRole("combobox", { name: "Domain" });
    await domain.fill("fern");
    await domain.press("Enter");
    await page.getByLabel("New alias").fill("books");
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await expect(
      page.getByRole("switch", { name: "books@fernpress.example" }),
    ).toBeChecked();
    await expect(page.getByRole("button", { name: "Hide sidebar" })).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.goto("/app");
    await page.getByRole("link", { name: /Lunch on Friday/ }).click();
    await expect(page.getByRole("heading", { name: "Lunch on Friday?" })).toBeFocused();
    await page.getByRole("button", { name: "Close message" }).click();
    await expect(page.getByRole("link", { name: /Lunch on Friday/ })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { name: "Lunch on Friday?" })).toBeFocused();
    await page.goBack();
    await expect(page.getByRole("link", { name: /Lunch on Friday/ })).toBeFocused();
  });
});
