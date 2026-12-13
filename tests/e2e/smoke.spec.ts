import { expect, test } from "@playwright/test";

test("embedded web application and API are available", async ({ page, request }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Mailonym" })).toBeVisible();
  await expect(page.getByRole("status")).toContainText("API connected");
  for (const path of ["/health/live", "/health/ready"]) {
    expect(await (await request.get(path)).json()).toEqual({ status: "ok" });
  }
  expect((await request.get("/api/v1/unknown")).status()).toBe(404);
});
