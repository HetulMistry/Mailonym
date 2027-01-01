import { Component, lazy, type ReactNode, StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router";

import { DevelopmentGate, Login, Verify } from "./product";
import "./styles.css";
import { ClerkCallback } from "./clerk";

const App = lazy(() => import("./app").then(({ App }) => ({ default: App })));

// The app is its own download, so visitors to the landing page skip it.
const Workspace = lazy(() =>
  import("./workspace/workspace").then((page) => ({ default: page.Workspace })),
);

// Production builds drop this branch, so the page and its code are not shipped.
const ComponentPreview = import.meta.env.DEV
  ? lazy(() =>
      import("./preview").then((page) => ({ default: page.ComponentPreview })),
    )
  : null;

export class ErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) return <p role="alert">Mailonym failed to load.</p>;
    return this.props.children;
  }
}

const root = document.getElementById("root");
if (!root) throw new Error("Mailonym root is missing");

createRoot(root).render(
  <StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <Routes>
          <Route
            path="/"
            element={
              <Suspense>
                <App />
              </Suspense>
            }
          />
          <Route path="/login" element={<Login />} />
          <Route path="/sso-callback" element={<ClerkCallback />} />
          <Route path="/auth/complete" element={<ClerkCallback />} />
          <Route path="/verify" element={<Verify />} />
          <Route
            path="/app"
            element={
              <DevelopmentGate>
                <Suspense>
                  <Workspace />
                </Suspense>
              </DevelopmentGate>
            }
          />
          {ComponentPreview && (
            <Route
              path="/components"
              element={
                <Suspense>
                  <ComponentPreview />
                </Suspense>
              }
            />
          )}
          <Route path="*" element={<p>Page not found.</p>} />
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>,
);
