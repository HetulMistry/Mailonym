import { animate } from "motion/mini";
import {
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link, useNavigate, useSearchParams } from "react-router";

import { Icon, type IconName } from "../components/icon";
import { canAnimate, useFlip } from "../components/landing-motion";
import { ThemeToggle } from "../components/theme-toggle";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { demoKey, post } from "../product";
import {
  accounts,
  type Mail,
  aliases as sampleAliases,
  workspaceMail,
} from "../sample-mail";
import { AliasTable } from "./alias-table";
import { type Command, CommandMenu } from "./command-menu";
import { Compose, emptyDraft } from "./compose";
import { folders } from "./folders";
import { Message } from "./message";
import { bump, Engraving, fly, inkOf, Stamp, slideMarker } from "./paper";
import "./workspace.css";

const views: {
  id: string;
  name: string;
  icon: IconName;
  bit: number;
  empty: string;
}[] = [
  {
    id: "inbox",
    name: "Inbox",
    icon: "inbox",
    bit: 1,
    empty: "You have read and filed everything.",
  },
  {
    id: "starred",
    name: "Starred",
    icon: "star",
    bit: 2,
    empty: "Star a message to keep it here.",
  },
  {
    id: "sent",
    name: "Sent",
    icon: "send",
    bit: 4,
    empty: "Mail you send appears here.",
  },
  {
    id: "archive",
    name: "Archive",
    icon: "archive",
    bit: 8,
    empty: "Archived mail stays here until you move it back.",
  },
];

// The address bar holds the place, so Back, reload and new tabs all work.
function place(at: { view?: string; account?: string; message?: string }) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(at)) {
    if (value) search.set(key, value);
  }
  return `/app?${search}`;
}

// Letters that were new on arrival lead the inbox, and keep their place once read.
const fresh = new Set(
  workspaceMail.filter(({ unread }) => unread).map(({ id }) => id),
);

function Place({
  to,
  view,
  current,
  onClick,
  children,
}: {
  to: string;
  view?: string;
  current: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Link
      to={to}
      data-view={view}
      aria-current={current ? "page" : undefined}
      onClick={onClick}
    >
      {current && <em ref={slideMarker} aria-hidden="true" />}
      {children}
    </Link>
  );
}

const roomy = () => window.matchMedia?.("(min-width: 761px)").matches ?? true;

export function Workspace() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [mail, setMail] = useState(workspaceMail);
  const [aliases, setAliases] = useState(sampleAliases);
  const [sidebar, setSidebar] = useState(roomy);
  const [searching, setSearching] = useState(false);
  const [writing, setWriting] = useState(false);
  const [draft, setDraft] = useState(emptyDraft);
  const [note, setNote] = useState<{ text: string; undo?: () => void }>();
  const list = useFlip<HTMLUListElement>();
  const title = useRef<HTMLHeadingElement>(null);
  const main = useRef<HTMLElement>(null);
  const aside = useRef<HTMLElement>(null);
  const wasOpen = useRef(sidebar);

  // Lay out the new column width once, then slide the sheet into place.
  useLayoutEffect(() => {
    const sheet = main.current;
    if (wasOpen.current === sidebar) return;
    wasOpen.current = sidebar;
    if (!sheet || !aside.current || !roomy() || !canAnimate()) return;
    const offset = aside.current.offsetWidth * (sidebar ? -1 : 1);
    const slide = animate(
      sheet,
      { transform: [`translateX(${offset}px)`, "none"] },
      { duration: 0.24, ease: [0.22, 1, 0.36, 1] },
    );
    return () => slide.cancel();
  }, [sidebar]);

  const preview =
    import.meta.env.DEV && sessionStorage.getItem(demoKey) === "yes";
  const onAliases = params.get("view") === "aliases";
  const view = views.find(({ id }) => id === params.get("view")) ?? views[0];
  const account =
    accounts.find(({ address }) => address === params.get("account"))
      ?.address ?? "";
  const isFresh = (item: Mail) => view.id === "inbox" && fresh.has(item.id);
  const { visible, unread, total, counts } = useMemo(() => {
    const visible: Mail[] = [];
    const counts = new Map<string, number>();
    let total = 0;
    let unread = 0;
    for (const item of mail) {
      const mask = folders(item);
      if (item.unread && mask & views[0].bit) {
        total++;
        counts.set(item.account, (counts.get(item.account) ?? 0) + 1);
      }
      if (!(mask & view.bit) || (account && item.account !== account)) continue;
      visible.push(item);
      if (item.unread) unread++;
    }
    if (view.id === "inbox") {
      visible.sort((a, b) => Number(fresh.has(b.id)) - Number(fresh.has(a.id)));
    }
    return { visible, unread, total, counts };
  }, [mail, view, account]);
  const open = onAliases
    ? undefined
    : mail.find(({ id }) => id === params.get("message"));
  const here = { view: view.id, account };

  function patch(id: string, change: Partial<Mail>) {
    setMail((all) =>
      all.map((item) => (item.id === id ? { ...item, ...change } : item)),
    );
  }

  function row(id: string) {
    return list.current?.querySelector<HTMLAnchorElement>(
      `[data-id="${id}"] a`,
    );
  }

  function close() {
    // Focus may still be on an older row; let it go so the closed one gets it.
    if (document.activeElement instanceof HTMLElement)
      document.activeElement.blur();
    navigate(place(here));
  }

  function archive(item: Mail) {
    const archived = !item.archived;
    const spot = [row(item.id), document.querySelector(".message-pane h2")];
    fly(
      spot.find((from) => from?.getClientRects().length),
      archived ? "archive" : "inbox",
    );
    patch(item.id, { archived });
    setNote({
      text: archived ? "Archived" : "Moved to inbox",
      undo: () => patch(item.id, { archived: !archived }),
    });
    // Starred keeps filed mail, so there the message stays put.
    if (view.id === "starred") return;
    const index = visible.indexOf(item);
    const next = visible[index + 1] ?? visible[index - 1];
    if (open?.id === item.id) {
      navigate(place({ ...here, message: next?.id }), { replace: true });
    }
    requestAnimationFrame(() => (next ? row(next.id) : title.current)?.focus());
  }

  function send() {
    fly(document.querySelector(".compose"), "sent");
    const id = `sent-${Date.now()}`;
    setMail((all) => [
      {
        id,
        account:
          accounts.find(({ address }) => address === draft.from)?.address ??
          accounts[0].address,
        alias: aliases.find(({ address }) => address === draft.from)?.address,
        from: draft.to,
        address: draft.to,
        subject: draft.subject || "No subject",
        body: draft.body,
        time: new Date().toTimeString().slice(0, 5),
        sent: true,
      },
      ...all,
    ]);
    setWriting(false);
    setDraft(emptyDraft);
    setNote({
      text: "Placed in Sent. Sample mail never leaves this page.",
      undo: () => {
        setMail((all) => all.filter((item) => item.id !== id));
        setDraft(draft);
        setWriting(true);
      },
    });
  }

  function undo() {
    note?.undo?.();
    setNote(undefined);
  }

  async function leave() {
    sessionStorage.removeItem(demoKey);
    if (!preview) {
      const response = await post("/api/v1/auth/logout", {}).catch(() => null);
      if (!response?.ok) {
        setNote({ text: "Could not sign out. Check your connection." });
        return;
      }
    }
    navigate("/login", { replace: true });
  }

  function step(by: number) {
    const focused = document.activeElement?.closest<HTMLElement>("[data-id]");
    const from = open?.id ?? focused?.dataset.id;
    const index = visible.findIndex(({ id }) => id === from);
    const next = visible[index === -1 ? 0 : index + by];
    if (!next) return;
    if (open) navigate(place({ ...here, message: next.id }), { replace: true });
    row(next.id)?.focus();
  }

  function withCurrent(act: (item: Mail) => void) {
    const focused = document.activeElement?.closest<HTMLElement>("[data-id]");
    const item = open ?? visible.find(({ id }) => id === focused?.dataset.id);
    if (item) act(item);
  }

  function star(item: Mail) {
    patch(item.id, { starred: !item.starred });
    if (!item.starred) bump("starred");
  }

  const keys: Record<string, () => void> = {
    j: () => step(1),
    k: () => step(-1),
    e: () => withCurrent(archive),
    s: () => withCurrent(star),
    c: () => setWriting(true),
    z: undo,
    "/": () => setSearching(true),
  };

  useEffect(() => {
    function press(event: KeyboardEvent) {
      if (document.querySelector("dialog[open]")) return;
      if (event.ctrlKey || event.metaKey) {
        if (event.key === "k") setSearching(true);
        else if (event.key === "\\") setSidebar((shown) => !shown);
        else return;
        event.preventDefault();
        return;
      }
      if (event.altKey) return;
      if (event.key === "Escape") {
        if (sidebar && !roomy()) setSidebar(false);
        else if (open) close();
        return;
      }
      if (
        event.target instanceof Element &&
        event.target.closest("input, textarea, select")
      )
        return;
      const act = keys[event.key];
      if (!act) return;
      event.preventDefault();
      act();
    }
    document.addEventListener("keydown", press);
    return () => document.removeEventListener("keydown", press);
  });

  // Closing a message drops focus with it, so hand it back to the list.
  const openId = open?.id;
  const lastOpen = useRef<string>(undefined);
  useEffect(() => {
    const closed = lastOpen.current;
    lastOpen.current = openId;
    if (!openId && closed && document.activeElement === document.body) {
      const link = list.current?.querySelector<HTMLAnchorElement>(
        `[data-id="${closed}"] a`,
      );
      (link ?? title.current)?.focus();
    }
  }, [openId, list]);

  const unreadId = open?.unread ? open.id : undefined;
  useEffect(() => {
    if (!unreadId) return;
    setMail((all) =>
      all.map((item) =>
        item.id === unreadId ? { ...item, unread: false } : item,
      ),
    );
  }, [unreadId]);

  useEffect(() => {
    if (!note) return;
    const timer = setTimeout(() => setNote(undefined), 7000);
    return () => clearTimeout(timer);
  }, [note]);

  // The sidebar covers the page on a phone, so step aside after a choice.
  const stepAside = () => {
    if (!roomy()) setSidebar(false);
  };

  function commands(): Command[] {
    return [
      { name: "Write a message", icon: "pen", run: () => setWriting(true) },
      ...views.map(({ id, name, icon }) => ({
        name: `Go to ${name}`,
        icon,
        run: () => navigate(place({ view: id })),
      })),
      {
        name: "Manage aliases",
        icon: "globe",
        run: () => navigate(place({ view: "aliases" })),
      },
      {
        name: sidebar ? "Hide sidebar" : "Show sidebar",
        icon: "sidebar",
        run: () => setSidebar(!sidebar),
      },
      ...mail.map((item) => ({
        name: item.subject,
        detail: item.from,
        text: `${item.address} ${item.alias ?? ""} ${item.body}`,
        icon: "mail" as const,
        run: () =>
          navigate(
            place({
              view: views.find(({ bit }) => folders(item) & bit)?.id,
              message: item.id,
            }),
          ),
      })),
    ];
  }

  const showSidebar = (
    <Button
      variant="quiet"
      size="icon"
      className="show-sidebar"
      aria-label="Show sidebar"
      title="Show sidebar (Ctrl \)"
      onClick={() => setSidebar(true)}
    >
      <Icon name="sidebar" />
    </Button>
  );

  return (
    <div
      className="workspace"
      data-ink={inkOf(account)}
      data-sidebar={sidebar}
      data-open={Boolean(open)}
    >
      <button
        type="button"
        className="sidebar-shade"
        aria-label="Close sidebar"
        tabIndex={-1}
        onClick={() => setSidebar(false)}
      />
      <aside ref={aside} inert={!sidebar} aria-label="Workspace">
        <div className="sidebar-head">
          <Link to="/" className="brand">
            <img src="/mailonym.svg" alt="" width="36" height="34" />
            Mailonym
          </Link>
          <Button
            variant="quiet"
            size="icon"
            aria-label="Hide sidebar"
            title="Hide sidebar (Ctrl \)"
            onClick={() => setSidebar(false)}
          >
            <Icon name="sidebar" />
          </Button>
        </div>
        <button
          type="button"
          className="jump"
          onClick={() => setSearching(true)}
        >
          <Icon name="search" size={16} /> Search or jump to
          <span>Ctrl K</span>
        </button>
        <Button size="small" onClick={() => setWriting(true)}>
          <Icon name="pen" size={16} />
          {draft === emptyDraft ? "Write" : "Continue draft"}
        </Button>
        <nav aria-label="Mail">
          {views.map(({ id, name, icon }) => (
            <Place
              key={id}
              view={id}
              to={place({ view: id })}
              current={!onAliases && !account && view.id === id}
              onClick={stepAside}
            >
              <Icon name={icon} size={18} /> {name}
              {id === "inbox" && <b>{total || ""}</b>}
            </Place>
          ))}
          <Place
            to={place({ view: "aliases" })}
            current={onAliases}
            onClick={stepAside}
          >
            <Icon name="globe" size={18} /> Aliases
          </Place>
        </nav>
        {["Your domain", "Connected account"].map((kind) => (
          <nav key={kind} aria-label={`${kind}s`}>
            <h2>{kind}s</h2>
            {accounts
              .filter((item) => item.kind === kind)
              .map(({ address, ink }) => (
                <Place
                  key={address}
                  to={place({ account: address })}
                  current={!onAliases && account === address}
                  onClick={stepAside}
                >
                  <i data-ink={ink} aria-hidden="true">
                    {address[0].toUpperCase()}
                  </i>
                  <span>{address}</span>
                  <b>{counts.get(address) ?? ""}</b>
                </Place>
              ))}
          </nav>
        ))}
        <div className="sidebar-foot">
          <Badge ink="half">Sample mail</Badge>
          <ThemeToggle />
          <Button variant="quiet" size="small" onClick={leave}>
            {preview ? "Leave preview" : "Sign out"}
          </Button>
        </div>
      </aside>

      <main ref={main}>
        {onAliases ? (
          <section className="pane page">
            <div className="pane-tools">{showSidebar}</div>
            <AliasTable
              aliases={aliases}
              mail={mail}
              domains={accounts
                .filter(({ kind }) => kind === "Your domain")
                .map(({ address }) => address.split("@")[1])}
              onChange={setAliases}
            />
          </section>
        ) : (
          <>
            <section className="pane list-pane" aria-labelledby="view-title">
              <header className="cover">
                <Engraving />
                {showSidebar}
                <div>
                  <h1 id="view-title" ref={title} tabIndex={-1}>
                    {view.name}
                  </h1>
                  <p>
                    {view.id === "inbox"
                      ? `${unread || "Nothing"} new`
                      : `${visible.length || "No"} ${visible.length === 1 ? "letter" : "letters"}`}
                    <span>{account || "All accounts"}</span>
                  </p>
                </div>
                <Button
                  variant="quiet"
                  size="icon"
                  className="show-sidebar"
                  aria-label="Write a message"
                  title="Write a message (C)"
                  onClick={() => setWriting(true)}
                >
                  <Icon name="pen" />
                </Button>
              </header>
              <ul ref={list} aria-label="Messages">
                {visible.map((item, index) => {
                  const today = item.time.includes(":");
                  const first =
                    index === 0 ||
                    isFresh(visible[index - 1]) ||
                    visible[index - 1].time.includes(":") !== today;
                  return (
                    <li
                      key={item.id}
                      data-id={item.id}
                      data-ink={inkOf(item.account)}
                      data-fresh={isFresh(item) || undefined}
                      data-day={
                        first && !isFresh(item)
                          ? today
                            ? "Today"
                            : "Earlier"
                          : undefined
                      }
                    >
                      <Link
                        to={place({ ...here, message: item.id })}
                        aria-current={item.id === open?.id}
                        data-unread={item.unread}
                      >
                        <Stamp
                          name={item.from}
                          account={item.account}
                          read={!item.unread}
                        />
                        <strong>
                          {item.sent && "To "}
                          {item.from}
                          {item.unread && (
                            <span className="sr-only">, unread</span>
                          )}
                        </strong>
                        <span className="row-text">
                          {item.subject}
                          <span> {item.body}</span>
                        </span>
                        <span className="row-meta">
                          {item.alias && (
                            <span className="row-alias">
                              {item.alias.split("@")[0]}
                            </span>
                          )}
                          {item.starred && (
                            <span className="row-star">
                              <Icon name="star" size={14} />
                              <span className="sr-only">Starred</span>
                            </span>
                          )}
                          <time>{item.time}</time>
                        </span>
                      </Link>
                      <div className="row-tools">
                        <button
                          type="button"
                          aria-pressed={Boolean(item.starred)}
                          aria-label={`Star ${item.subject}`}
                          onClick={() => star(item)}
                        >
                          <Icon name="star" size={16} />
                        </button>
                        <button
                          type="button"
                          aria-label={`${item.archived ? "Move to inbox" : "Archive"}: ${item.subject}`}
                          onClick={() => archive(item)}
                        >
                          <Icon
                            name={item.archived ? "inbox" : "archive"}
                            size={16}
                          />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
              {!visible.length && (
                <div className="list-empty">
                  <Engraving />
                  <h2>Nothing in {view.name.toLowerCase()}</h2>
                  <p>{view.empty}</p>
                </div>
              )}
              <p className="list-keys">
                <kbd>J</kbd> <kbd>K</kbd> move <kbd>E</kbd> archive <kbd>S</kbd>{" "}
                star <kbd>C</kbd> write
              </p>
            </section>
            {open && (
              <Message
                key={open.id}
                mail={open}
                onClose={close}
                onStar={() => star(open)}
                onArchive={() => archive(open)}
                onDraft={(text) => {
                  patch(open.id, { draft: text });
                  setNote(undefined);
                }}
                onReply={(text) => {
                  const before = open.replies ?? [];
                  patch(open.id, { replies: [...before, text], draft: "" });
                  setNote({
                    text: "Reply added. Sample mail never leaves this page.",
                    undo: () =>
                      patch(open.id, { replies: before, draft: text }),
                  });
                }}
              />
            )}
          </>
        )}
      </main>

      <div className="note" aria-live="polite">
        {note && (
          <div>
            <p>{note.text}</p>
            {note.undo && (
              <Button variant="quiet" size="small" onClick={undo}>
                Undo
              </Button>
            )}
          </div>
        )}
      </div>
      {searching && (
        <CommandMenu
          commands={commands()}
          onClose={() => setSearching(false)}
        />
      )}
      {writing && (
        <Compose
          draft={draft}
          senders={[
            ...accounts.map(({ address }) => address),
            ...aliases.filter(({ on }) => on).map(({ address }) => address),
          ]}
          onChange={(next) => {
            setDraft(next);
            // Undo would put the sent message back over this one.
            setNote(undefined);
          }}
          onClose={() => setWriting(false)}
          onSend={send}
        />
      )}
    </div>
  );
}
