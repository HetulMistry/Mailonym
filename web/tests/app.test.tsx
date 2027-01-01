import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router";

import { App } from "../src/app";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("shows the Mailonym identity and the running API version", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(Response.json({ version: "test" })),
  );
  render(
    <MemoryRouter>
      <App />
    </MemoryRouter>,
  );
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
    "Many aliases. One inbox.",
  );
  expect(screen.getByRole("banner").textContent).toContain("Mailonym");
  expect(screen.getByRole("status").textContent).toContain("Connecting");
  await screen.findByText("API connected (test)");
});

it("keeps demo changes local when the API is unavailable", async () => {
  const request = vi.fn().mockRejectedValue(new Error("offline"));
  vi.stubGlobal("fetch", request);
  render(
    <MemoryRouter>
      <App />
    </MemoryRouter>,
  );
  await screen.findByText("API unavailable");
  const [shop, news, code] = screen.getAllByRole("switch");
  expect(screen.getAllByRole("listitem")).toHaveLength(3);
  fireEvent.click(shop);
  expect(screen.queryByText("To shop@alias.example")).toBeNull();
  expect(screen.getByText("2 active aliases")).toBeTruthy();
  expect(news.getAttribute("aria-checked")).toBe("true");
  fireEvent.click(news);
  expect(screen.getByText("1 active alias")).toBeTruthy();
  fireEvent.click(code);
  expect(screen.getByText("All aliases off")).toBeTruthy();
  expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  expect(screen.getByText(/Turn on an alias/)).toBeTruthy();
  fireEvent.click(shop);
  expect(screen.getByRole("listitem").textContent).toContain(
    "To shop@alias.example",
  );
  expect(screen.getByText("1 active alias")).toBeTruthy();
  expect(request).toHaveBeenCalledTimes(1);
  expect(request.mock.calls[0][0]).toBe("/api/v1/version");
});
