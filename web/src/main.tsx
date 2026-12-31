import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router";

import { App, ErrorBoundary } from "./app";
import { Dashboard, DevelopmentGate, Login, Verify } from "./product";
import "./styles.css";
import { ClerkCallback } from "./clerk";

const root = document.getElementById("root");
if (!root) throw new Error("Mailonym root is missing");

createRoot(root).render(
  <StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<App />} />
          <Route path="/login" element={<Login />} />
          <Route path="/sso-callback" element={<ClerkCallback />} />
          <Route path="/auth/complete" element={<ClerkCallback />} />
          <Route path="/verify" element={<Verify />} />
          <Route
            path="/app"
            element={
              <DevelopmentGate>
                <Dashboard />
              </DevelopmentGate>
            }
          />
          <Route path="*" element={<p>Page not found.</p>} />
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>,
);
