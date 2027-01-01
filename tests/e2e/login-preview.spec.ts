import { expect, test } from "@playwright/test";

test("development sign-in preview and return flow", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Sign in to Mailonym" })).toBeVisible();
  await page.getByRole("button", { name: /Skip sign-in for development/ }).click();
  await expect(page.getByRole("heading", { name: "Good to see you." })).toBeVisible();
  await expect(page.getByText("Sample workspace")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Good to see you." })).toBeVisible();
  await page.getByRole("button", { name: "Leave preview" }).click();
  await page.goto("/app");
  await expect(page.getByRole("heading", { name: "Sign in to Mailonym" })).toBeVisible();
});
