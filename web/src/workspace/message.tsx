import { type FormEvent, useEffect, useRef } from "react";

import { Icon } from "../components/icon";
import { Button } from "../components/ui/button";
import type { Mail } from "../sample-mail";
import { sendWithKeys } from "./compose";
import { inkOf, press, Stamp } from "./paper";

export function Message({
  mail,
  onClose,
  onStar,
  onArchive,
  onDraft,
  onReply,
}: {
  mail: Mail;
  onClose: () => void;
  onStar: () => void;
  onArchive: () => void;
  onDraft: (text: string) => void;
  onReply: (text: string) => void;
}) {
  const title = useRef<HTMLHeadingElement>(null);
  const you = mail.alias ?? mail.account;
  const draft = mail.draft ?? "";

  useEffect(() => {
    // Where the message covers the list, the focused row is gone.
    const list = document.querySelector<HTMLElement>(".list-pane");
    if (list && getComputedStyle(list).display === "none")
      title.current?.focus();
  }, []);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (draft.trim()) onReply(draft.trim());
  }

  return (
    <article
      className="pane message-pane"
      data-ink={inkOf(mail.account)}
      aria-labelledby="message-title"
    >
      <div className="pane-tools">
        <Button
          variant="quiet"
          size="icon"
          aria-label="Close message"
          title="Close message (Esc)"
          onClick={onClose}
        >
          <Icon name="x" size={18} />
        </Button>
        <Button
          variant="quiet"
          size="small"
          aria-pressed={Boolean(mail.starred)}
          onClick={onStar}
        >
          <Icon name="star" size={16} /> Star
        </Button>
        <Button variant="quiet" size="small" onClick={onArchive}>
          <Icon name={mail.archived ? "inbox" : "archive"} size={16} />
          {mail.archived ? "Move to inbox" : "Archive"}
        </Button>
      </div>
      <div className="page-body">
        <header>
          <h2 id="message-title" ref={title} tabIndex={-1}>
            {mail.subject}
          </h2>
          <div className="franking" aria-hidden="true">
            <Stamp name={mail.from} account={mail.account} />
            <span className="struck" ref={press}>
              {mail.time}
            </span>
          </div>
        </header>
        <dl className="properties">
          <div>
            <dt>{mail.sent ? "To" : "From"}</dt>
            <dd>
              {mail.from}
              {mail.from !== mail.address && <span>{mail.address}</span>}
            </dd>
          </div>
          <div>
            <dt>{mail.sent ? "From" : "To"}</dt>
            <dd>
              {you}
              {mail.alias && <span>Alias of {mail.account}</span>}
            </dd>
          </div>
          <div>
            <dt>{mail.sent ? "Sent" : "Received"}</dt>
            <dd>{mail.time}</dd>
          </div>
          {mail.trackers && (
            <div>
              <dt>Trackers</dt>
              <dd>{mail.trackers} blocked</dd>
            </div>
          )}
        </dl>
        {mail.body.split("\n\n").map((text) => (
          <p key={text}>{text}</p>
        ))}
        {mail.replies?.map((text, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: replies are only ever added at the end
          <section key={index} className="reply">
            <h3>You, as {you}</h3>
            <p>{text}</p>
          </section>
        ))}
        {!mail.sent && (
          <form className="reply-box" onSubmit={submit}>
            <textarea
              aria-label="Your reply"
              rows={3}
              value={draft}
              placeholder={`Reply to ${mail.from}`}
              onChange={({ target }) => onDraft(target.value)}
              onKeyDown={sendWithKeys}
            />
            <div>
              <small>From {you}</small>
              <Button type="submit" size="small" disabled={!draft.trim()}>
                Reply
              </Button>
            </div>
          </form>
        )}
      </div>
    </article>
  );
}
