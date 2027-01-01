import { type KeyboardEvent, useEffect, useRef, useState } from "react";

import { Icon, type IconName } from "../components/icon";

export type Command = {
  name: string;
  icon: IconName;
  detail?: string;
  // Searched but not shown.
  text?: string;
  run: () => void;
};

export function CommandMenu({
  commands,
  onClose,
}: {
  commands: Command[];
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const needle = query.trim().toLowerCase();
  const named = ({ name }: Command) =>
    Number(name.toLowerCase().includes(needle));
  const found = commands
    .filter(({ name, detail, text }) =>
      `${name} ${detail ?? ""} ${text ?? ""}`.toLowerCase().includes(needle),
    )
    .sort((a, b) => named(b) - named(a));

  useEffect(() => dialog.current?.showModal(), []);
  useEffect(() => {
    dialog.current
      ?.querySelector(`#command-${active}`)
      ?.scrollIntoView({ block: "nearest" });
  }, [active]);

  function run(command: Command | undefined) {
    if (!command) return;
    // Close first, so focus is free for whatever the command opens.
    dialog.current?.close();
    command.run();
  }

  function press(event: KeyboardEvent) {
    const last = found.length - 1;
    if (event.key === "ArrowDown") setActive(active >= last ? 0 : active + 1);
    else if (event.key === "ArrowUp")
      setActive(active <= 0 ? Math.max(last, 0) : active - 1);
    else if (event.key === "Enter") run(found[active]);
    else return;
    event.preventDefault();
  }

  return (
    <dialog
      ref={dialog}
      className="commands"
      aria-label="Search or jump to"
      closedby="any"
      onClose={onClose}
    >
      <label className="commands-search">
        <Icon name="search" size={18} />
        <input
          role="combobox"
          aria-label="Search mail and commands"
          aria-expanded="true"
          aria-controls="command-list"
          aria-activedescendant={found.length ? `command-${active}` : undefined}
          placeholder="Search mail or jump to"
          value={query}
          onChange={({ target }) => {
            setQuery(target.value);
            setActive(0);
          }}
          onKeyDown={press}
        />
      </label>
      <div id="command-list" role="listbox" aria-label="Results">
        {found.map((command, index) => (
          <button
            key={command.name + command.detail}
            id={`command-${index}`}
            type="button"
            role="option"
            tabIndex={-1}
            aria-selected={index === active}
            onPointerMove={() => setActive(index)}
            onClick={() => run(command)}
          >
            <Icon name={command.icon} size={16} />
            <span>{command.name}</span>
            <small>{command.detail}</small>
          </button>
        ))}
      </div>
      {!found.length && <p role="status">Nothing matches “{query.trim()}”.</p>}
    </dialog>
  );
}
