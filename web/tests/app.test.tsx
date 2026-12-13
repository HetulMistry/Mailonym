import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { App } from "../src/app";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("shows the Mailonym identity and the running API version", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ version: "test" })));
  render(<App />);
  expect(screen.getByRole("heading").textContent).toBe("Mailonym");
  await screen.findByText("API connected (test)");
});

it("reports API unavailability", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
  render(<App />);
  await screen.findByText("API unavailable");
});
