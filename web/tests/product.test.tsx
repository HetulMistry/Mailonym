import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router";

vi.mock("../src/clerk", () => ({ startGoogle: vi.fn() }));
import { startGoogle } from "../src/clerk";

import { Dashboard, DevelopmentGate, Login } from "../src/product";

afterEach(() => {
  cleanup();
  sessionStorage.clear();
  vi.unstubAllGlobals();
});

function flow(initial: string) {
  return render(
    <MemoryRouter initialEntries={[initial]}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          path="/app"
          element={
            <DevelopmentGate>
              <Dashboard />
            </DevelopmentGate>
          }
        />
      </Routes>
    </MemoryRouter>,
  );
}

it("redirects an unapproved preview and skips sign-in only for development", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(new Response(null, { status: 401 })),
  );
  flow("/app");
  await screen.findByRole("heading", { name: "Sign in to Mailonym" });
  fireEvent.click(
    screen.getByRole("button", { name: /Skip sign-in for development/ }),
  );
  expect(
    screen.getByRole("heading", { name: "Good to see you." }),
  ).toBeTruthy();
  expect(screen.getByText("Sample workspace")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Leave preview" }));
  expect(
    screen.getByRole("heading", { name: "Sign in to Mailonym" }),
  ).toBeTruthy();
  expect(sessionStorage.getItem("mailonym-development-preview")).toBeNull();
});

it("does not offer email login when delivery is unavailable", () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(new Response(null, { status: 401 })),
  );
  flow("/login");
  expect(
    screen
      .getByRole("button", { name: /Email me a sign-in link/ })
      .getAttribute("disabled"),
  ).not.toBeNull();
});

it("shows configured Google and sends a magic link request", async () => {
  const request = vi.fn().mockImplementation((path: string) => {
    if (path.endsWith("/providers"))
      return Promise.resolve(
        Response.json({
          email: true,
          google: true,
          clerkPublishableKey: "pk_test_fixture",
        }),
      );
    if (path.endsWith("/session"))
      return Promise.resolve(new Response(null, { status: 401 }));
    return Promise.resolve(new Response(null, { status: 202 }));
  });
  vi.stubGlobal("fetch", request);
  flow("/login");
  expect(
    await screen.findByRole("button", { name: "Continue with Google" }),
  ).toBeTruthy();
  fireEvent.change(screen.getByLabelText("Email address"), {
    target: { value: "you@example.com" },
  });
  fireEvent.click(
    screen.getByRole("button", { name: /Email me a sign-in link/ }),
  );
  await screen.findByText(/Check your inbox for a sign-in link/);
  expect(request).toHaveBeenCalledWith(
    "/api/v1/auth/email/request",
    expect.objectContaining({
      method: "POST",
      body: JSON.stringify({ email: "you@example.com" }),
    }),
  );
});

it("starts Clerk Google login and restores the button after failure", async () => {
  vi.mocked(startGoogle).mockRejectedValueOnce(new Error("offline"));
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockImplementation((path: string) =>
        Promise.resolve(
          path.endsWith("/providers")
            ? Response.json({
                email: true,
                google: true,
                clerkPublishableKey: "pk_test_fixture",
              })
            : new Response(null, { status: 401 }),
        ),
      ),
  );
  flow("/login");
  await screen.findByText("Email me a sign-in link");
  const button = screen.getByRole("button", { name: "Continue with Google" });
  await vi.waitFor(() => expect(button.hasAttribute("disabled")).toBe(false));
  fireEvent.click(button);
  expect(button.hasAttribute("disabled")).toBe(true);
  await screen.findByText(
    "Google sign-in could not be started. Please try again.",
  );
  expect(startGoogle).toHaveBeenCalledWith("pk_test_fixture");
  expect(button.hasAttribute("disabled")).toBe(false);
});
