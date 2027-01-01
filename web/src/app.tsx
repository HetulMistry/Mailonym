import {
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { Link } from "react-router";

import { getVersion } from "./api";
import { AliasDemo } from "./components/alias-demo";
import { DomainDemo } from "./components/domain-demo";
import { Engraved } from "./components/engraved";
import { Flap, Icon } from "./components/icon";
import { InboxDemo } from "./components/inbox-demo";
import {
  enter,
  enterHero,
  useMotionAllowed,
} from "./components/landing-motion";
import { Mailbox } from "./components/mailbox";
import { PostPile } from "./components/post-pile";
import { RateCard } from "./components/rate-card";
import { Airmail, StampAlbum, useStamps } from "./components/stamps";
import { ThemeToggle } from "./components/theme-toggle";
import { TrackerLoupe } from "./components/tracker-loupe";
import { Button, buttonVariants } from "./components/ui/button";
import { Wordmark } from "./components/wordmark";

const repository = "https://github.com/HetulMistry/Mailonym";
const roadmap = `${repository}/blob/main/ROADMAP.md`;
const setup = `git clone ${repository}
cd Mailonym
bun install
bun run dev:local`;

function Brand() {
  return (
    <a href="#top" className="brand">
      <img src="/mailonym.svg" alt="" width="36" height="34" />
      Mailonym
    </a>
  );
}

function Header({ onDark }: { onDark: () => void }) {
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
    <header className="site-header">
      <div className="wrap masthead">
        <Brand />
        <Button
          ref={trigger}
          className="menu-toggle"
          variant="quiet"
          size="icon"
          aria-expanded={open}
          aria-controls="navigation"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen(!open)}
        >
          <Icon name={open ? "x" : "menu"} />
        </Button>
        <nav id="navigation" aria-label="Main" data-open={open}>
          <a href="#inbox">Inbox</a>
          <a href="#domains">Domains</a>
          <a href="#aliases">Aliases</a>
          <a href="#pricing">Pricing</a>
          <a href="#faq">FAQ</a>
        </nav>
        <div className="masthead-actions">
          <a
            className={`${buttonVariants("quiet", "icon")} source-link`}
            href={repository}
            aria-label="GitHub"
          >
            <Icon name="github" />
          </a>
          <ThemeToggle onChange={(theme) => theme === "dark" && onDark()} />
          <Link
            to="/login"
            className={`${buttonVariants("outline", "small")} github`}
          >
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
          Every address. <Engraved>One inbox.</Engraved>
        </h1>
        <p>
          Mailonym is a free, self-hosted email client. Bring your own domains
          and the accounts you already have, and hand out aliases instead of
          your real address.
        </p>
        <div className="hero-actions">
          <a className={buttonVariants()} href="#inbox">
            Try the demo <Icon name="arrow-right" />
          </a>
          <a className={buttonVariants("outline")} href="#self-hosting">
            Run it locally
          </a>
        </div>
        <small>In development. The demos here use sample mail.</small>
      </div>
      {children}
    </section>
  );
}

const questions = [
  [
    "Can I use Mailonym for my email today?",
    "Not yet. You can run the web app and API locally and sign in. Live mailboxes, custom domains and connected accounts are still being built, so keep your current provider for now.",
  ],
  [
    "Is it really free for more than one domain?",
    "Yes. Every feature in the self-hosted version is free, with no charge per domain or mailbox. You pay your registrar for the domain and your host for the server.",
  ],
  [
    "Do I have to leave my current email provider?",
    "No. The plan is to connect existing accounts over IMAP and SMTP. Your mail stays with the provider, and Mailonym syncs messages and folders.",
  ],
  [
    "What is an email alias?",
    "An alias is a second address that points to your inbox. If you use a different one for each site, you can stop mail from one site without changing your main address.",
  ],
  [
    "Who can see my mail?",
    "Mailonym will run on a server you choose, and it sends no usage data to us. Whoever runs that server can reach the mail stored on it, and a connected provider keeps its own copy.",
  ],
];

export function App() {
  const motionAllowed = useMotionAllowed();
  const [paused, setPaused] = useState(false);
  const [flight, setFlight] = useState(0);
  const stamps = useStamps();
  const { collect } = stamps;
  const sendAirmail = useCallback(() => {
    setFlight((count) => count + 1);
    collect("airmail");
  }, [collect]);
  return (
    <>
      <Header onDark={() => collect("night")} />
      <main>
        <Hero>
          <Mailbox
            motionAllowed={motionAllowed}
            paused={paused}
            onToggle={() => setPaused((value) => !value)}
            onOpen={() => collect("door")}
          />
        </Hero>
        <InboxDemo
          onSearch={(query) =>
            query.trim().toLowerCase() === "airmail" && sendAirmail()
          }
          onRestore={() => collect("undo")}
        />
        <DomainDemo onDomains={(count) => count >= 3 && collect("domains")} />
        <AliasDemo
          motionAllowed={motionAllowed}
          paused={paused}
          onAllOff={() => collect("silence")}
        />
        <TrackerLoupe />
        <RateCard roadmap={roadmap} />
        <section className="wrap info" id="self-hosting">
          <h2>Run it on your machine</h2>
          <div>
            <p>
              The development build starts the web app, the API, PostgreSQL and
              a test mailbox. You need Docker, Go, Node.js and Bun.
            </p>
            <SetupCommands />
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
                  {question} <Flap />
                </summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>
        <PostPile repository={repository} />
      </main>
      <footer className="wrap">
        <Brand />
        <a href="#self-hosting">Self-hosting</a>
        <a href={roadmap}>Roadmap</a>
        <a href={repository}>GitHub</a>
        <StampAlbum stamps={stamps} />
        {import.meta.env.DEV && <Link to="/components">Components</Link>}
        <ApiStatus />
        <Wordmark />
      </footer>
      <Airmail flight={flight} onTyped={sendAirmail} />
    </>
  );
}

function SetupCommands() {
  const [note, setNote] = useState("Copy");
  return (
    <div className="setup">
      <pre>
        <code>{setup}</code>
      </pre>
      <Button
        variant="outline"
        size="small"
        onClick={() =>
          navigator.clipboard
            .writeText(setup)
            .then(() => setNote("Copied"))
            .catch(() => setNote("Copy failed"))
        }
      >
        <Icon name={note === "Copied" ? "check" : "copy"} size={16} />
        <span aria-live="polite">{note}</span>
      </Button>
    </div>
  );
}

// Visitors can do nothing about a missing API, so only development says so.
const unavailable = import.meta.env.DEV ? "API unavailable" : "";

function ApiStatus() {
  const [status, setStatus] = useState(
    import.meta.env.DEV ? "Connecting to the API…" : "",
  );

  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => {
      controller.abort();
      setStatus(unavailable);
    }, 5000);
    getVersion(controller.signal)
      .then((version) => {
        if (!controller.signal.aborted) setStatus(`API connected (${version})`);
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus(unavailable);
      })
      .finally(() => clearTimeout(timeout));
    return () => {
      controller.abort();
      clearTimeout(timeout);
    };
  }, []);

  return <p role="status">{status}</p>;
}
