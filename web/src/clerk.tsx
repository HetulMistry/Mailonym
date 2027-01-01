import { useEffect, useState } from "react";
import { Link } from "react-router";

// Clerk's documented CDN distribution keeps unconfigured self-hosted instances
// free of third-party requests. Only the Google flow loads this SDK.
type ClerkClient = {
  load(options: { telemetry: { disabled: boolean } }): Promise<void>;
  client: {
    signIn: {
      authenticateWithRedirect(options: {
        strategy: "oauth_google";
        redirectUrl: string;
        redirectUrlComplete: string;
      }): Promise<void>;
    };
  };
  handleRedirectCallback(options: {
    signInFallbackRedirectUrl: string;
    signUpFallbackRedirectUrl: string;
    signInForceRedirectUrl: string;
    signUpForceRedirectUrl: string;
  }): Promise<void>;
  session: { getToken(): Promise<string | null> } | null;
  signOut(): Promise<void>;
};
declare global {
  interface Window {
    Clerk?: ClerkClient;
  }
}
let loading: Promise<ClerkClient> | undefined;

export function loadClerk(key: string): Promise<ClerkClient> {
  if (loading) return loading;
  loading = (async () => {
    const parts = key.split("_");
    if (parts.length !== 3 || parts[0] !== "pk")
      throw new Error("Clerk is not configured.");
    const decoded = atob(parts[2]);
    const host = decoded.slice(0, -1);
    if (!decoded.endsWith("$") || !/^[a-z0-9.-]+$/i.test(host))
      throw new Error("Invalid Clerk configuration.");
    if (!window.Clerk) {
      await new Promise<void>((resolve, reject) => {
        const script = document.createElement("script");
        const timer = window.setTimeout(() => {
          script.remove();
          reject(new Error("Sign-in timed out."));
        }, 15000);
        script.src = `https://${host}/npm/@clerk/clerk-js@5/dist/clerk.browser.js`;
        script.async = true;
        script.crossOrigin = "anonymous";
        script.dataset.clerkPublishableKey = key;
        script.onload = () => {
          clearTimeout(timer);
          resolve();
        };
        script.onerror = () => {
          clearTimeout(timer);
          script.remove();
          reject(new Error("Could not load sign-in."));
        };
        document.head.appendChild(script);
      });
    }
    if (!window.Clerk) throw new Error("Sign-in unavailable.");
    await window.Clerk.load({ telemetry: { disabled: true } });
    return window.Clerk;
  })().catch((error) => {
    loading = undefined;
    throw error;
  });
  return loading;
}

export async function startGoogle(key: string) {
  const clerk = await loadClerk(key);
  // Require a fresh provider flow when starting from the login screen.
  if (clerk.session) await clerk.signOut();
  await clerk.client.signIn.authenticateWithRedirect({
    strategy: "oauth_google",
    redirectUrl: `${window.location.origin}/sso-callback`,
    redirectUrlComplete: `${window.location.origin}/auth/complete`,
  });
}

let completion: Promise<void> | undefined;
async function completeClerk() {
  const response = await fetch("/api/v1/auth/providers");
  if (!response.ok) throw new Error("Sign-in unavailable.");
  const providers = await response.json();
  const clerk = await loadClerk(providers.clerkPublishableKey);
  if (window.location.pathname === "/sso-callback") {
    await clerk.handleRedirectCallback({
      signInFallbackRedirectUrl: "/auth/complete",
      signUpFallbackRedirectUrl: "/auth/complete",
      signInForceRedirectUrl: "/auth/complete",
      signUpForceRedirectUrl: "/auth/complete",
    });
    return;
  }
  const token = await clerk.session?.getToken();
  if (!token)
    throw new Error("Google sign-in could not be completed. Please try again.");
  const exchange = await fetch("/api/v1/auth/clerk/exchange", {
    method: "POST",
    credentials: "same-origin",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!exchange.ok)
    throw new Error(
      exchange.status === 409
        ? "This email may already have an account. Use your existing sign-in method."
        : "Google sign-in could not be completed. Please try again.",
    );
  // Clerk is an identity handoff; the local HttpOnly session owns app access.
  await clerk.signOut();
  sessionStorage.removeItem("mailonym-development-preview");
  window.location.replace("/app");
}

export function ClerkCallback() {
  const [message, setMessage] = useState("Completing Google sign-in…");
  useEffect(() => {
    let active = true;
    completion ??= completeClerk();
    completion.catch((error: Error) => {
      completion = undefined;
      if (active) setMessage(error.message);
    });
    return () => {
      active = false;
    };
  }, []);
  return (
    <main className="verify-page wrap">
      <section className="login-panel">
        <h1>Signing you in</h1>
        <p role="status">{message}</p>
        <Link className="text-link" to="/login">
          Back to sign in
        </Link>
      </section>
    </main>
  );
}
