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
  const demo = page.getByRole("region", { name: "A different address for every site" });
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

  const aliases = page.getByRole("link", { name: "Aliases", exact: true });

  // Loops run only on screen, and the hero and demo never share one.
  await expect.poll(letters).toBe(2);
  await expect.poll(activeRoutes).toBe(0);
  await aliases.click();
  await expect.poll(activeRoutes).toBe(3);
  await expect.poll(letters).toBe(0);
  await shop.press("Space");
  await expect(shop).not.toBeChecked();
  await expect.poll(activeRoutes).toBe(2);
  await shop.press("Space");
  await expect.poll(activeRoutes).toBe(3);
  await expect(shop).toBeFocused();
  await expect(demo.getByText("3 active aliases")).toBeVisible();

  await page.getByRole("button", { name: "Pause animations" }).press("Space");
  await expect(page.locator(".flight")).toBeInViewport();
  await expect.poll(letters).toBe(0);
  await aliases.click();
  await expect(shop).toBeInViewport();
  await expect.poll(activeRoutes).toBe(0);
  await page.getByRole("button", { name: "Resume animations" }).press("Enter");
  await expect.poll(letters).toBe(2);
  await aliases.click();
  await expect.poll(activeRoutes).toBe(3);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator(".flight")).toHaveCount(0);
  await expect.poll(activeRoutes).toBe(0);
  await expect(demo.locator(".routes g")).toHaveCount(3);
});

test("the footer dot follows the pointer, returns home and respects reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const word = page.locator(".wordmark");
  const dotX = () =>
    word
      .locator("circle")
      .evaluate((dot) => new DOMMatrix(getComputedStyle(dot).transform).e);
  const home = await dotX();
  // Skip the smooth scroll, so the word is still while it is measured.
  await page.evaluate(() =>
    scrollTo({ top: document.body.scrollHeight, behavior: "instant" }),
  );
  const box = await word.boundingBox();
  if (!box) throw new Error("The wordmark is not visible");
  // hover() waits for the page to settle and finds the word again each time.
  const point = (along: number) =>
    word.hover({ position: { x: box.width * along, y: box.height / 2 } });
  await point(0.1);
  await expect.poll(dotX).toBeCloseTo(45.45, 1);
  await point(0.9);
  await expect.poll(dotX).toBeGreaterThan(350);
  await page.mouse.move(0, 0);
  await expect.poll(dotX).toBeCloseTo(home, 1);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await point(0.9);
  expect(await dotX()).toBeCloseTo(home, 1);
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
  const demo = page.getByRole("region", {
    name: "A different address for every site",
  });
  await page.getByRole("button", { name: "Open the mailbox" }).click();
  await expect(page.getByText("Stamp found")).toBeVisible();
  await demo.getByRole("switch").first().press("Space");
  await expect(page.getByText("2 active aliases")).toBeVisible();
  await expect(demo.getByRole("listitem")).toHaveCount(2);
  await page.getByRole("button", { name: "Hide preview" }).press("Space");
  await expect(page.getByText("Sample messages")).toBeHidden();
  await page.getByRole("button", { name: "Preview inbox" }).press("Enter");
  await expect(demo.getByRole("listitem")).toHaveCount(2);
  expect(await animations()).toBe(0);
  await page.getByText("What is an email alias?").press("Enter");
  await expect(page.getByText(/An alias is a second address/)).toBeVisible();
  expect(await animations()).toBe(0);
});

test("the page keeps to two typefaces without italics, and the mouse lifts the headline ink", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const phrase = page.locator("h1 .engraved");
  await expect(phrase).toBeVisible();
  const type = await page.evaluate(() => {
    const styles = [...document.body.querySelectorAll("*")].map((node) =>
      getComputedStyle(node),
    );
    return {
      families: new Set(styles.map(({ fontFamily }) => fontFamily)).size,
      italics: styles.filter(({ fontStyle }) => fontStyle !== "normal").length,
    };
  });
  expect(type).toEqual({ families: 2, italics: 0 });
  const lift = () =>
    phrase.evaluate((node) =>
      Number.parseFloat(getComputedStyle(node).getPropertyValue("--lift")),
    );
  await expect.poll(lift).toBe(0);
  await phrase.hover();
  await expect.poll(lift).toBeGreaterThan(40);
  await page.mouse.move(0, 0);
  await expect.poll(lift).toBe(0);
});

test("the envelope opens with the scroll and never blocks the sample inbox", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.goto("/");
  // How much of the inbox the envelope still covers, in pixels.
  const covered = () =>
    page.evaluate(() => {
      const edge = (selector: string, side: "top" | "bottom") =>
        document.querySelector(selector)?.getBoundingClientRect()[side] ?? 0;
      return edge(".client", "bottom") - edge(".unsealed-front", "top");
    });
  await expect.poll(covered).toBeGreaterThan(400);
  await page.getByRole("link", { name: "Try the demo" }).click();
  await expect.poll(covered).toBeLessThan(10);
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await expect.poll(covered).toBeGreaterThan(400);
  // Keyboard users can reach the inbox before the envelope has opened.
  await page
    .getByRole("searchbox", { name: "Search sample mail" })
    .evaluate((field: HTMLElement) => field.focus({ preventScroll: true }));
  await expect.poll(covered).toBeLessThan(10);
});

test("the glass follows the pointer and the tracker tags", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const section = page.getByRole("region", {
    name: "Some mail watches you open it",
  });
  await section.getByRole("button", { name: "Remote logo" }).press("Enter");
  await expect(section.getByText(/can report back too/)).toBeVisible();
  const glass = section.locator(".loupe");
  const before = await glass.boundingBox();
  await section.locator(".sheet-link span").first().hover();
  await expect(
    section.getByRole("button", { name: "Tagged link" }),
  ).toHaveAttribute("aria-pressed", "true");
  expect((await glass.boundingBox())?.y).not.toBe(before?.y);
});

test("letters fall, can be thrown and come to rest", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.goto("/");
  await page
    .locator(".pile")
    .evaluate((pile) => pile.scrollIntoView({ behavior: "instant" }));
  const letter = page.locator(".piece", { hasText: "shop@" });
  const room = page.locator(".pile-room");
  const gap = async () => {
    const floor = await room.boundingBox();
    const box = await letter.boundingBox();
    if (!floor || !box) return Number.NaN;
    return Math.abs(floor.y + floor.height - box.y - box.height);
  };
  await expect.poll(gap).toBeLessThan(4);
  const box = await letter.boundingBox();
  if (!box) throw new Error("The letter is not visible");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + 300, box.y - 260, { steps: 8 });
  await expect.poll(gap).toBeGreaterThan(80);
  await page.mouse.up();
  const still = async () => {
    const styles = () =>
      room.evaluate((node) =>
        [...node.children].map((child) => child.getAttribute("style")).join(),
      );
    const first = await styles();
    await page.waitForTimeout(300);
    return first === (await styles());
  };
  await expect.poll(still, { timeout: 20_000 }).toBe(true);
});
