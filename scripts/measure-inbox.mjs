import { chromium } from "@playwright/test";

// Run against a local production build. No account, server or network needed.
const browser = await chromium.launch({
  channel: process.env.MAILONYM_BROWSER_CHANNEL || undefined,
});
try {
  for (let run = 1; run <= 3; run++) {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    await page.route("**/*", (route) => {
      const { origin, pathname } = new URL(route.request().url());
      if (origin !== "http://fixture.test") return route.abort();
      if (pathname === "/api/v1/auth/session")
        return route.fulfill({ json: { email: "reader@example.test" } });
      const file = pathname === "/app" ? "/index.html" : pathname;
      return route.fulfill({ path: "web/dist" + file });
    });
    const session = await page.context().newCDPSession(page);
    async function measure(stage) {
      await session.send("HeapProfiler.collectGarbage");
      const { usedSize } = await session.send("Runtime.getHeapUsage");
      const jsBytes = await page.evaluate(() =>
        performance.getEntriesByType("resource")
          .filter((entry) => entry.name.endsWith(".js"))
          .reduce((sum, entry) => sum + entry.decodedBodySize, 0),
      );
      console.log({ run, stage, jsHeapBytes: usedSize, jsBytes });
    }
    await page.goto("http://fixture.test/app");
    await page.getByText("Sample mail").waitFor();
    await measure("inbox");
    for (let i = 0; i < 5; i++) {
      await page.getByText("Search or jump to").click();
      await page.getByRole("combobox").fill("proof");
      await page.keyboard.press("Escape");
      await page.locator("dialog").waitFor({ state: "detached" });
    }
    await measure("after five searches");
    await page.context().close();
  }
} finally {
  await browser.close();
}
