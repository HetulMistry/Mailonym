import { useState } from "react";
import { Icon } from "./icon";

const aliases = [
  { name: "shop", icon: "shopping-bag" },
  { name: "news", icon: "newspaper" },
  { name: "code", icon: "code-xml" },
] as const;

export function AliasDemo() {
  const [enabled, setEnabled] = useState(() => aliases.map(() => true));
  const count = enabled.filter(Boolean).length;

  return (
    <section
      className="demo wrap"
      id="how-it-works"
      aria-labelledby="demo-title"
    >
      <div className="explanation">
        <h2 id="demo-title">How it works</h2>
        <p>
          Each alias forwards mail to the same inbox. Switch one off to stop
          mail to just that address.
        </p>
        <small>Interactive demo · No real mail is sent</small>
      </div>
      <div className="diagram">
        <fieldset>
          <legend className="sr-only">Sample aliases</legend>
          {aliases.map(({ name, icon }, index) => (
            <label key={name} className="alias">
              <Icon name={icon} />
              <span>{name}@alias.example</span>
              <input
                type="checkbox"
                role="switch"
                aria-checked={enabled[index]}
                checked={enabled[index]}
                onChange={() =>
                  setEnabled((current) =>
                    current.map((on, i) => (i === index ? !on : on)),
                  )
                }
              />
            </label>
          ))}
        </fieldset>
        <svg
          className="routes"
          aria-hidden="true"
          viewBox="0 0 120 200"
          preserveAspectRatio="none"
          fill="none"
        >
          {enabled[0] && <path d="M0 28H19C66 28 40 100 84 100" />}
          {enabled[1] && <path d="M0 100H84" />}
          {enabled[2] && <path d="M0 172H19C66 172 40 100 84 100" />}
          {count > 0 && <path className="arrow" d="M84 100H118m-7-7 7 7-7 7" />}
        </svg>
        <div className="inbox">
          <Icon name="inbox" size={32} />
          <strong>Your inbox</strong>
          <p aria-live="polite">
            {count === 0
              ? "All aliases off"
              : `${count} active ${count === 1 ? "alias" : "aliases"}`}
          </p>
        </div>
      </div>
    </section>
  );
}
