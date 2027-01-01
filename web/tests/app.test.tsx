import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router";

import { App } from "../src/app";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
});

function renderOffline() {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
  render(
    <MemoryRouter>
      <App />
    </MemoryRouter>,
  );
}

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
    "Every address. One inbox.",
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
  const demo = within(
    screen.getByRole("region", { name: "A different address for every site" }),
  );
  const [shop, news, code] = demo.getAllByRole("switch");
  expect(demo.getAllByRole("listitem")).toHaveLength(3);
  fireEvent.click(shop);
  expect(demo.queryByText("To shop@alias.example")).toBeNull();
  expect(demo.getByText("2 active aliases")).toBeTruthy();
  expect(news.getAttribute("aria-checked")).toBe("true");
  fireEvent.click(news);
  expect(demo.getByText("1 active alias")).toBeTruthy();
  fireEvent.click(code);
  expect(demo.getByText("All aliases off")).toBeTruthy();
  expect(demo.queryAllByRole("listitem")).toHaveLength(0);
  expect(demo.getByText(/Turn on an alias/)).toBeTruthy();
  fireEvent.click(shop);
  expect(demo.getByRole("listitem").textContent).toContain(
    "To shop@alias.example",
  );
  expect(demo.getByText("1 active alias")).toBeTruthy();
  expect(request).toHaveBeenCalledTimes(1);
  expect(request.mock.calls[0][0]).toBe("/api/v1/version");
});

it("searches, archives and restores sample mail", () => {
  renderOffline();
  const inbox = within(screen.getByRole("region", { name: /All your mail/ }));
  const subjects = () =>
    inbox.queryAllByRole("listitem").map((row) => row.textContent);
  expect(subjects()).toHaveLength(6);

  fireEvent.click(inbox.getByRole("button", { name: /maya@post.example/ }));
  expect(subjects()).toHaveLength(2);
  fireEvent.click(inbox.getByRole("button", { name: /All mail/ }));

  const search = inbox.getByRole("searchbox");
  fireEvent.change(search, { target: { value: "parcel" } });
  expect(subjects()).toHaveLength(1);
  expect(inbox.getAllByText("shop@juniper.example")).toHaveLength(1);
  // Typing a shortcut letter in the search field must not archive anything.
  fireEvent.keyDown(search, { key: "e" });
  expect(subjects()).toHaveLength(1);

  fireEvent.click(inbox.getByRole("button", { name: "Archive" }));
  expect(inbox.getByText("No messages match “parcel”.")).toBeTruthy();
  fireEvent.change(search, { target: { value: "" } });
  expect(subjects()).toHaveLength(5);
  fireEvent.click(inbox.getByRole("button", { name: "Undo" }));
  expect(subjects()).toHaveLength(6);
  expect(screen.getByText("1 of 6 stamps found")).toBeTruthy();
});

it("cleans, validates and limits demo domains at no charge", () => {
  renderOffline();
  const demo = within(screen.getByRole("region", { name: /Every domain/ }));
  const field = demo.getByLabelText("Your domain");
  const add = (value: string) => {
    fireEvent.change(field, { target: { value } });
    fireEvent.click(demo.getByRole("button", { name: "Add domain" }));
  };
  add("not a domain");
  expect(demo.getByText(/Enter a domain/)).toBeTruthy();
  add(" https://www.Studio.example/contact ");
  expect(demo.getByText("10 mail.studio.example")).toBeTruthy();
  add("studio.example");
  expect(demo.getByText("2 domains × $0")).toBeTruthy();
  for (const name of ["a1", "b2", "c3", "d4", "e5"]) add(`${name}.example`);
  expect(demo.getByText("6 domains × $0")).toBeTruthy();
  expect(demo.getByText(/The demo holds six/)).toBeTruthy();
  fireEvent.click(demo.getByRole("button", { name: "Remove d4.example" }));
  expect(demo.getByText("10 mail.juniper.example")).toBeTruthy();
  expect(demo.getByText("$0 a month")).toBeTruthy();
});

it("keeps found stamps and ignores damaged storage", () => {
  localStorage.setItem("mailonym-stamps", "{broken");
  renderOffline();
  expect(screen.getByText("0 of 6 stamps found")).toBeTruthy();
  for (const key of "airmail") fireEvent.keyDown(document.body, { key });
  fireEvent.click(screen.getByRole("button", { name: "Open the mailbox" }));
  expect(screen.getByText("2 of 6 stamps found")).toBeTruthy();
  cleanup();
  renderOffline();
  expect(screen.getByText("2 of 6 stamps found")).toBeTruthy();
});

it("explains each tracker in the sample newsletter and marks blocking as planned", () => {
  renderOffline();
  const section = within(
    screen.getByRole("region", { name: "Some mail watches you open it" }),
  );
  expect(section.getByText(/A picture one pixel wide/)).toBeTruthy();
  const link = section.getByRole("button", { name: "Tagged link" });
  fireEvent.click(link);
  expect(link.getAttribute("aria-pressed")).toBe("true");
  expect(section.getByText(/passes through a counter/)).toBeTruthy();
  expect(section.queryByText(/A picture one pixel wide/)).toBeNull();
  expect(section.getByText("Planned")).toBeTruthy();
});
