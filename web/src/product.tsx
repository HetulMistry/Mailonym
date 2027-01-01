import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, Navigate, useNavigate } from "react-router";

import { Icon } from "./components/icon";
import { Button, buttonVariants } from "./components/ui/button";
import { ThemeToggle } from "./components/theme-toggle";

import { startGoogle } from "./clerk";

const demoKey = "mailonym-development-preview";

type Account = { email: string };

async function session(): Promise<Account | null> {
  const response = await fetch("/api/v1/auth/session", {
    credentials: "same-origin",
  });
  if (!response.ok) return null;
  return response.json();
}

async function post(path: string, payload: object): Promise<Response> {
  return fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify(payload),
  });
}

export function DevelopmentGate({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<Account | null | undefined>(undefined);
  const preview =
    import.meta.env.DEV && sessionStorage.getItem(demoKey) === "yes";
  useEffect(() => {
    if (preview) return;
    let active = true;
    session()
      .then((value) => {
        if (active) setAccount(value);
      })
      .catch(() => {
        if (active) setAccount(null);
      });
    return () => {
      active = false;
    };
  }, [preview]);
  if (preview) return children;
  if (account === undefined)
    return (
      <main className="wrap auth-loading" role="status">
        Checking your session…
      </main>
    );
  if (account === null) return <Navigate to="/login" replace />;
  return children;
}

export function Login() {
  const navigate = useNavigate();
  const [message, setMessage] = useState(
    new URLSearchParams(window.location.search).has("error")
      ? "Google sign-in could not be completed. Please try again."
      : "",
  );
  const [pending, setPending] = useState(false);
  const [googlePending, setGooglePending] = useState(false);
  const [providers, setProviders] = useState({
    email: false,
    google: false,
    clerkPublishableKey: "",
  });

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/v1/auth/providers", { signal: controller.signal })
      .then((response) => response.json())
      .then(setProviders)
      .catch(() => {});
    session()
      .then((account) => {
        if (account) navigate("/app", { replace: true });
      })
      .catch(() => {});
    return () => controller.abort();
  }, [navigate]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!providers.email) {
      setMessage("Email sign-in is not configured on this instance.");
      return;
    }
    const email = new FormData(event.currentTarget).get("email");
    setPending(true);
    try {
      const response = await post("/api/v1/auth/email/request", { email });
      setMessage(
        response.ok
          ? "Check your inbox for a sign-in link. It expires in 10 minutes."
          : "Could not send a sign-in link. Please try again later.",
      );
    } catch {
      setMessage("Could not reach the server. Please try again later.");
    } finally {
      setPending(false);
    }
  }

  function preview() {
    sessionStorage.setItem(demoKey, "yes");
    navigate("/app");
  }

  return (
    <div className="product-page">
      <header className="product-top wrap">
        <Link to="/" className="brand">
          <img src="/mailonym.svg" alt="" width="36" height="34" />
          Mailonym
        </Link>
        <div className="product-top-actions">
          <ThemeToggle />
          <Link to="/" className="product-back">
            Back to home <Icon name="arrow-up-right" size={16} />
          </Link>
        </div>
      </header>
      <main className="login-layout wrap">
        <aside className="login-story">
          <span className="eyebrow">Your mail, your rules</span>
          <h1>
            One place for <em>every identity.</em>
          </h1>
          <p>
            Give each service its own address. See where messages arrive, and
            keep control of what reaches your inbox.
          </p>
          <div className="login-illustration" aria-hidden="true">
            <span>shop@yourdomain.com</span>
            <span>news@yourdomain.com</span>
            <span>work@yourdomain.com</span>
            <div className="login-destination">
              <Icon name="inbox" size={28} /> Your inbox
            </div>
          </div>
          <small>
            Mailonym is in development. The preview uses sample data.
          </small>
        </aside>
        <section className="login-panel" aria-labelledby="login-title">
          <span className="eyebrow">Welcome back</span>
          <h2 id="login-title">Sign in to Mailonym</h2>
          <p>Use a secure email link or your Google account to continue.</p>
          <Button
            className="google-action"
            variant="outline"
            disabled={
              pending ||
              googlePending ||
              !providers.google ||
              !providers.clerkPublishableKey
            }
            title={
              providers.google
                ? undefined
                : "Google sign-in is not configured on this instance"
            }
            onClick={async (event) => {
              const button = event.currentTarget;
              setGooglePending(true);
              setMessage("");
              try {
                await startGoogle(providers.clerkPublishableKey);
              } catch {
                setMessage(
                  "Google sign-in could not be started. Please try again.",
                );
                setGooglePending(false);
                requestAnimationFrame(() => button.focus());
              }
            }}
          >
            <span className="google-mark" aria-hidden="true">
              G
            </span>{" "}
            {googlePending ? "Connecting to Google…" : "Continue with Google"}
          </Button>
          <div id="clerk-captcha" />
          <div className="login-divider">
            <span>or continue with email</span>
          </div>
          <form onSubmit={submit}>
            <label htmlFor="email">Email address</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              placeholder="you@example.com"
              required
            />
            <Button
              type="submit"
              disabled={pending || googlePending || !providers.email}
            >
              {pending ? "Sending link…" : "Email me a sign-in link"}{" "}
              <Icon name="arrow-right" size={18} />
            </Button>
          </form>
          {message && (
            <p className="login-notice" role="status">
              {message}
            </p>
          )}
          {import.meta.env.DEV && (
            <div className="preview-entry">
              <span>Building locally?</span>
              <p>
                Explore the product layout with sample content. No account is
                created.
              </p>
              <Button variant="outline" onClick={preview}>
                Skip sign-in for development{" "}
                <Icon name="arrow-right" size={18} />
              </Button>
            </div>
          )}
          <small>Sign-in links are single use. No password is needed.</small>
        </section>
      </main>
    </div>
  );
}

export function Verify() {
  const navigate = useNavigate();
  const token = new URLSearchParams(window.location.search).get("token");
  const [status, setStatus] = useState(
    token
      ? "Ready to confirm your email address."
      : "This sign-in link is incomplete. Request a new one.",
  );
  async function confirm() {
    if (!token) {
      setStatus("This sign-in link is incomplete.");
      return;
    }
    setStatus("Confirming…");
    try {
      const response = await post("/api/v1/auth/email/verify", { token });
      if (!response.ok) {
        setStatus(
          "This link has expired or has already been used. Request a new one.",
        );
        return;
      }
      navigate("/app", { replace: true });
    } catch {
      setStatus("Could not reach the server. Please try again.");
    }
  }
  return (
    <main className="verify-page wrap">
      <Link to="/" className="brand">
        <img src="/mailonym.svg" alt="" width="36" height="34" />
        Mailonym
      </Link>
      <section className="login-panel">
        <span className="eyebrow">One final step</span>
        <h1>Confirm your email.</h1>
        <p role="status">{status}</p>
        <Button onClick={confirm} disabled={!token || status === "Confirming…"}>
          Confirm and continue <Icon name="arrow-right" size={18} />
        </Button>
        <Link to="/login" className="text-link">
          Back to sign in
        </Link>
      </section>
    </main>
  );
}

export function Dashboard() {
  const navigate = useNavigate();
  const preview =
    import.meta.env.DEV && sessionStorage.getItem(demoKey) === "yes";
  async function leave() {
    sessionStorage.removeItem(demoKey);
    if (!preview) await post("/api/v1/auth/logout", {});
    navigate("/login", { replace: true });
  }
  return (
    <div className="product-page dashboard-page">
      <header className="product-top wrap">
        <Link to="/" className="brand">
          <img src="/mailonym.svg" alt="" width="36" height="34" />
          Mailonym
        </Link>
        <div className="product-top-actions">
          <ThemeToggle />
          <Button variant="outline" onClick={leave}>
            {preview ? "Leave preview" : "Sign out"}
          </Button>
        </div>
      </header>
      <main className="dashboard-layout wrap">
        <aside className="dashboard-sidebar" aria-label="Workspace navigation">
          <span className="eyebrow">Personal workspace</span>
          <div className="sidebar-active">
            <Icon name="inbox" /> Overview
          </div>
          <p>
            Identities and messages will appear here when account and mail
            processing are ready.
          </p>
          <span className="sidebar-bottom">Development preview</span>
        </aside>
        <div className="dashboard-content">
          <div className="dashboard-heading">
            <div>
              <span className="eyebrow">Workspace overview</span>
              <h1>Good to see you.</h1>
              <p>A home for your email identities, all under your control.</p>
            </div>
            <span className="demo-badge">
              {preview ? "Sample workspace" : "Workspace setup in progress"}
            </span>
          </div>
          <div className="dashboard-cards">
            <section className="dashboard-card">
              <Icon name="inbox" />
              <span>Inbox</span>
              <strong>0</strong>
              <p>
                No messages yet. Inbound mail processing is still in
                development.
              </p>
            </section>
            <section className="dashboard-card">
              <Icon name="plus" />
              <span>Identities</span>
              <strong>0</strong>
              <p>Creating and managing aliases will be available here.</p>
            </section>
          </div>
          <section className="dashboard-next">
            <div>
              <span className="eyebrow">Getting started</span>
              <h2>Your workspace is taking shape.</h2>
              <p>
                Mailonym is being built in stages. Follow the roadmap to see
                what is available now and what comes next.
              </p>
            </div>
            <a
              className={buttonVariants("outline")}
              href="https://github.com/HetulMistry/Mailonym/blob/main/ROADMAP.md"
            >
              View roadmap <Icon name="arrow-up-right" size={18} />
            </a>
          </section>
        </div>
      </main>
    </div>
  );
}
