import { Component, type ReactNode, useEffect, useRef, useState } from "react";
import { Link } from "react-router";

import { getVersion } from "./api";
import { AliasDemo } from "./components/alias-demo";
import { Icon } from "./components/icon";
import {
  enter,
  enterHero,
  useMotionAllowed,
} from "./components/landing-motion";
import { Mailbox } from "./components/mailbox";
import { ThemeToggle } from "./components/theme-toggle";
import { Button, buttonVariants } from "./components/ui/button";

const repository = "https://github.com/HetulMistry/Mailonym";

function Brand() {
  return (
    <a href="#top" className="brand">
      <img src="/mailonym.svg" alt="" width="36" height="34" />
      Mailonym
    </a>
  );
}

function Header() {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    function dismiss(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      trigger.current?.focus();
    }
    function close(event: Event) {
      if (!(event.target instanceof Element)) return;
      if (trigger.current?.contains(event.target)) return;
      if (event.type === "focusin" && event.target.closest("#navigation"))
        return;
      setOpen(false);
    }
    document.addEventListener("keydown", dismiss);
    document.addEventListener("click", close);
    document.addEventListener("focusin", close);
    return () => {
      document.removeEventListener("keydown", dismiss);
      document.removeEventListener("click", close);
      document.removeEventListener("focusin", close);
    };
  }, [open]);
  return (
    <header id="top">
      <div className="wrap masthead">
        <Brand />
        <Button
          ref={trigger}
          className="menu-toggle"
          variant="outline"
          aria-expanded={open}
          aria-controls="navigation"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen(!open)}
        >
          <Icon name={open ? "x" : "menu"} />
        </Button>
        <nav id="navigation" aria-label="Main" data-open={open}>
          <a href="#how-it-works">How it works</a>
          <a href="#self-hosting">Self-hosting</a>
          <a href="#faq">FAQ</a>
        </nav>
        <div className="masthead-actions"><ThemeToggle />
        <Link to="/login" className={`${buttonVariants("outline")} github`}>
          Sign in <Icon name="arrow-right" size={16} />
        </Link>
        </div>
      </div>
    </header>
  );
}

function Hero({ children }: { children: ReactNode }) {
  return (
    <section className="hero wrap" aria-labelledby="headline">
      <div ref={enterHero}>
        <h1 id="headline">
          Many aliases. <span>One inbox.</span>
        </h1>
        <p>
          Keep your real email private. Give each site a unique address with
          Mailonym, an email alias service you can host yourself.
        </p>
        <div className="hero-actions">
          <Link className={buttonVariants()} to="/login">
            Explore Mailonym <Icon name="arrow-right" />
          </Link>
          <a className={buttonVariants("outline")} href="#how-it-works">
            Try the demo <Icon name="arrow-right" />
          </a>
        </div>
      </div>
      {children}
    </section>
  );
}

const questions = [
  [
    "What is an email alias?",
    "An alias is a second address that points to your inbox. If you use a different one for each site, you can stop mail from one site without changing your main address.",
  ],
  [
    "Can I receive email with Mailonym today?",
    "No. You can run the web app and API locally. Creating real aliases, receiving mail and forwarding it to a verified inbox are still in development.",
  ],
  [
    "Will I need my own domain?",
    "The planned self-hosted setup uses a domain you control for aliases. You won’t need a domain to try the demo or run the current development build.",
  ],
  [
    "Will Mailonym be free to self-host?",
    "Yes. Mailonym is designed to run without a subscription. You cover the cost of your domain and any server you use.",
  ],
];

export function App() {
  const motionAllowed = useMotionAllowed();
  const [paused, setPaused] = useState(false);
  return (
    <>
      <Header />
      <main>
        <Hero>
          <Mailbox
            motionAllowed={motionAllowed}
            paused={paused}
            onToggle={() => setPaused((value) => !value)}
          />
        </Hero>
        <AliasDemo motionAllowed={motionAllowed} paused={paused} />
        <section className="wrap info" id="self-hosting">
          <h2>Self-hosting</h2>
          <div>
            <p>
              Run the development build on your own machine with Docker Compose.
              It includes the web app, API, PostgreSQL and a test mailbox. Live
              email delivery is still in development.
            </p>
            <a
              className="text-link"
              href={`${repository}/blob/main/docs/development/GETTING_STARTED.md`}
            >
              Local setup guide <Icon name="arrow-up-right" />
            </a>
          </div>
        </section>
        <section className="wrap info" id="faq">
          <h2>FAQ</h2>
          <div>
            {questions.map(([question, answer]) => (
              <details
                key={question}
                onToggle={({ currentTarget }) => {
                  if (!currentTarget.open) return;
                  const paragraph = currentTarget.querySelector("p");
                  if (paragraph) enter(paragraph, 0.2, 6);
                }}
              >
                <summary>
                  {question} <Icon name="plus" />
                </summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <footer className="wrap">
        <Brand />
        <a href={`${repository}/blob/main/ROADMAP.md`}>Roadmap</a>
        <ApiStatus />
      </footer>
    </>
  );
}

function ApiStatus() {
  const [status, setStatus] = useState("Connecting to the API…");

  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => {
      controller.abort();
      setStatus("API unavailable");
    }, 5000);
    getVersion(controller.signal)
      .then((version) => {
        if (!controller.signal.aborted) setStatus(`API connected (${version})`);
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus("API unavailable");
      })
      .finally(() => clearTimeout(timeout));
    return () => {
      controller.abort();
      clearTimeout(timeout);
    };
  }, []);

  return <p role="status">{status}</p>;
}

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
