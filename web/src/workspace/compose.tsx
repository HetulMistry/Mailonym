import { type KeyboardEvent, useEffect, useRef } from "react";

import { Icon } from "../components/icon";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Select } from "../components/ui/select";
import { accounts } from "../sample-mail";

export const emptyDraft = {
  from: accounts[0].address,
  to: "",
  subject: "",
  body: "",
};
export type Draft = typeof emptyDraft;

export function sendWithKeys(event: KeyboardEvent<HTMLTextAreaElement>) {
  if (event.key === "Enter" && (event.ctrlKey || event.metaKey))
    event.currentTarget.form?.requestSubmit();
}

// The draft lives in the workspace, so closing this window never loses it.
export function Compose({
  draft,
  senders,
  onChange,
  onClose,
  onSend,
}: {
  draft: Draft;
  senders: string[];
  onChange: (draft: Draft) => void;
  onClose: () => void;
  onSend: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const to = useRef<HTMLInputElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
    to.current?.focus();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="compose"
      aria-labelledby="compose-title"
      onClose={onClose}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSend();
        }}
      >
        <header>
          <h2 id="compose-title">New message</h2>
          <Button
            variant="quiet"
            size="icon"
            aria-label="Close and keep draft"
            title="Close and keep draft (Esc)"
            onClick={() => dialog.current?.close()}
          >
            <Icon name="x" size={18} />
          </Button>
        </header>
        <label htmlFor="compose-from">From</label>
        <Select
          id="compose-from"
          options={senders}
          value={draft.from}
          onChange={(from) => onChange({ ...draft, from })}
        />
        <label htmlFor="compose-to">To</label>
        <Input
          id="compose-to"
          type="email"
          required
          ref={to}
          autoComplete="off"
          placeholder="name@example.com"
          value={draft.to}
          onChange={({ target }) => onChange({ ...draft, to: target.value })}
        />
        <input
          className="compose-subject"
          aria-label="Subject"
          placeholder="Subject"
          value={draft.subject}
          onChange={({ target }) =>
            onChange({ ...draft, subject: target.value })
          }
        />
        <textarea
          aria-label="Message"
          placeholder="Write your message"
          rows={9}
          value={draft.body}
          onChange={({ target }) => onChange({ ...draft, body: target.value })}
          onKeyDown={sendWithKeys}
        />
        <footer>
          <small>Sample mail. Nothing is delivered.</small>
          <Button type="submit">
            Send <Icon name="send" size={18} />
          </Button>
        </footer>
      </form>
    </dialog>
  );
}
