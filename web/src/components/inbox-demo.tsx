import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { accounts, messages } from "../sample-mail";
import { Icon } from "./icon";
import { canAnimate, useFlip } from "./landing-motion";
import { Button } from "./ui/button";

export function InboxDemo({
  onSearch,
  onRestore,
}: {
  onSearch: (query: string) => void;
  onRestore: () => void;
}) {
  const [account, setAccount] = useState("");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState(messages[0].id);
  // Small screens show the list or the message, never both.
  const [reading, setReading] = useState(false);
  const [starred, setStarred] = useState(["lunch"]);
  const [archived, setArchived] = useState<string[]>([]);
  const client = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const list = useFlip<HTMLUListElement>();

  const needle = query.trim().toLowerCase();
  const inbox = messages.filter(({ id }) => !archived.includes(id));
  const visible = inbox.filter(
    (message) =>
      (!account || message.account === account) &&
      `${message.from} ${message.subject} ${message.body} ${message.alias ?? ""}`
        .toLowerCase()
        .includes(needle),
  );
  const open = visible.find(({ id }) => id === openId) ?? visible[0];
  const isStarred = open && starred.includes(open.id);

  useEffect(() => {
    // Does nothing on wide screens, where the button is not displayed.
    if (reading) back.current?.focus();
  }, [reading]);

  function row(id: string) {
    return list.current?.querySelector<HTMLButtonElement>(
      `[data-id="${id}"] button`,
    );
  }

  function move(step: number) {
    if (!open) return;
    const next = visible[visible.indexOf(open) + step];
    if (!next) return;
    setOpenId(next.id);
    row(next.id)?.focus();
  }

  function archive() {
    if (!open) return;
    const index = visible.indexOf(open);
    const next = visible[index + 1] ?? visible[index - 1];
    setArchived([...archived, open.id]);
    setReading(false);
    if (next) setOpenId(next.id);
    // The focused control can leave with the message, so keep focus here.
    client.current?.focus({ preventScroll: true });
  }

  function restore() {
    const last = archived.at(-1);
    if (!last) return;
    setArchived(archived.slice(0, -1));
    setOpenId(last);
    client.current?.focus({ preventScroll: true });
    onRestore();
  }

  function star() {
    if (!open) return;
    setStarred(
      isStarred
        ? starred.filter((id) => id !== open.id)
        : [...starred, open.id],
    );
  }

  // The key on the page goes down with the one on the keyboard.
  function strike(key: string) {
    if (!canAnimate()) return;
    for (const cap of client.current?.querySelectorAll("kbd") ?? []) {
      if (cap.textContent?.toLowerCase() !== key) continue;
      cap.animate(
        {
          backgroundColor: ["var(--color-primary)", "var(--surface)"],
          color: ["var(--on-primary)", "var(--muted)"],
          transform: ["scale(0.86)", "none"],
        },
        { duration: 420, easing: "ease-out" },
      );
    }
  }

  function shortcut(event: KeyboardEvent) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target instanceof HTMLInputElement) {
      if (event.key === "Escape") setQuery("");
      return;
    }
    const actions: Record<string, () => void> = {
      j: () => move(1),
      k: () => move(-1),
      e: archive,
      s: star,
      z: restore,
      "/": () => search.current?.focus(),
    };
    const action = actions[event.key];
    if (!action) return;
    event.preventDefault();
    strike(event.key);
    action();
  }

  return (
    <section
      className="wrap inbox-section"
      id="inbox"
      aria-labelledby="inbox-title"
    >
      <div className="section-head">
        <h2 id="inbox-title">All your mail, side by side</h2>
        <p>
          Mail for your own domains sits next to the accounts you already have.
          Search it, star it or archive it below. Go on, this one works.
        </p>
      </div>
      <div className="unsealed">
        <div className="unsealed-back" aria-hidden="true">
          <div className="unsealed-flap" />
        </div>
        {/* biome-ignore lint/a11y/noStaticElementInteractions: the shortcuts repeat buttons inside */}
        <div
          className="client"
          ref={client}
          tabIndex={-1}
          data-reading={reading}
          onKeyDown={shortcut}
        >
          <div className="client-bar">
            <label className="field client-search">
              <Icon name="search" size={18} />
              <span className="sr-only">Search sample mail</span>
              <input
                ref={search}
                type="search"
                value={query}
                placeholder="Search"
                onChange={({ target }) => {
                  setQuery(target.value);
                  setReading(false);
                  onSearch(target.value);
                }}
              />
            </label>
            <small>Sample inbox</small>
          </div>
          <fieldset className="client-accounts">
            <legend className="sr-only">Accounts</legend>
            {[{ address: "", kind: "Every account" }, ...accounts].map(
              ({ address, kind }) => (
                <button
                  key={address}
                  type="button"
                  aria-pressed={account === address}
                  onClick={() => {
                    setAccount(address);
                    setReading(false);
                  }}
                >
                  <strong>{address || "All mail"}</strong>
                  <span>{kind}</span>
                  <b>
                    {
                      inbox.filter((m) => !address || m.account === address)
                        .length
                    }
                  </b>
                </button>
              ),
            )}
          </fieldset>
          <div className="client-list">
            <ul ref={list} aria-label="Messages">
              {visible.map((message) => (
                <li key={message.id} data-id={message.id}>
                  <button
                    type="button"
                    aria-current={message === open}
                    onClick={() => {
                      setOpenId(message.id);
                      setReading(true);
                    }}
                  >
                    <strong>{message.from}</strong>
                    <time>{message.time}</time>
                    <span>{message.subject}</span>
                    {starred.includes(message.id) && (
                      <i>
                        <Icon name="star" size={14} />
                        <span className="sr-only">Starred</span>
                      </i>
                    )}
                  </button>
                </li>
              ))}
            </ul>
            {!visible.length && (
              <p>
                {needle
                  ? `No messages match “${query.trim()}”.`
                  : "Inbox empty. Undo brings a message back."}
              </p>
            )}
          </div>
          <div className="client-message">
            <div className="client-actions">
              <Button
                ref={back}
                variant="quiet"
                size="small"
                className="client-back"
                onClick={() => {
                  setReading(false);
                  const id = open?.id;
                  requestAnimationFrame(() => id && row(id)?.focus());
                }}
              >
                Back to messages
              </Button>
              <Button
                variant="outline"
                size="small"
                aria-pressed={Boolean(isStarred)}
                disabled={!open}
                onClick={star}
              >
                <Icon name="star" size={16} /> Star
              </Button>
              <Button
                variant="outline"
                size="small"
                disabled={!open}
                onClick={archive}
              >
                <Icon name="archive" size={16} /> Archive
              </Button>
            </div>
            {open && (
              <article key={open.id}>
                <h3>{open.subject}</h3>
                <p className="client-route">
                  From {open.from} to {open.alias ?? open.account}
                </p>
                <p>{open.body}</p>
                <dl>
                  <div>
                    <dt>Replies go out as</dt>
                    <dd>{open.alias ?? open.account}</dd>
                  </div>
                  {open.trackers && (
                    <div>
                      <dt>Trackers blocked</dt>
                      <dd>{open.trackers}</dd>
                    </div>
                  )}
                </dl>
              </article>
            )}
          </div>
          <div className="client-foot">
            <p aria-live="polite">
              {archived.length > 0 && `${archived.length} archived`}
            </p>
            {archived.length > 0 && (
              <Button variant="quiet" size="small" onClick={restore}>
                <Icon name="undo" size={16} /> Undo
              </Button>
            )}
            <p className="client-keys">
              <kbd>J</kbd> <kbd>K</kbd> move <kbd>E</kbd> archive <kbd>S</kbd>{" "}
              star <kbd>/</kbd> search
            </p>
          </div>
        </div>
        <div className="unsealed-front" aria-hidden="true">
          <svg
            aria-hidden="true"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
          >
            <path d="M0 0 50 16 100 0V100H0Z" />
            <path d="M0 100 47 15M100 100 53 15" />
          </svg>
          <div className="unsealed-seal">
            <svg
              aria-hidden="true"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
            >
              <path d="M0 0 50 99 100 0Z" />
            </svg>
            <img src="/mailonym.svg" alt="" width="44" height="44" />
          </div>
        </div>
      </div>
    </section>
  );
}
