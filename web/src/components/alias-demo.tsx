import { useState } from "react";
import { Flap, Icon } from "./icon";
import { enter, traceRoute, useLoop } from "./landing-motion";
import { Button } from "./ui/button";
import { Switch } from "./ui/switch";

const aliases = [
  {
    name: "shop",
    icon: "shopping-bag",
    subject: "Your order is on its way",
    route: "M0 28H19C66 28 40 100 84 100",
  },
  {
    name: "news",
    icon: "newspaper",
    subject: "Sunday reading list",
    route: "M0 100H84",
  },
  {
    name: "code",
    icon: "code-xml",
    subject: "Your pull request was merged",
    route: "M0 172H19C66 172 40 100 84 100",
  },
] as const;

function Delivery({ index, paused }: { index: number; paused: boolean }) {
  const ref = useLoop(traceRoute, paused);
  return (
    <path
      ref={ref}
      data-index={index}
      d={`${aliases[index].route}H116`}
      pathLength="1"
      strokeDasharray="0 2"
      strokeLinecap="round"
      strokeWidth="7"
      opacity="0"
    />
  );
}

function revealPreview(panel: HTMLDivElement | null) {
  if (panel) return enter(panel, 0.24, 8);
}

export function AliasDemo({
  motionAllowed,
  paused,
  onAllOff,
}: {
  motionAllowed: boolean;
  paused: boolean;
  onAllOff: () => void;
}) {
  const [enabled, setEnabled] = useState(() => aliases.map(() => true));
  const [preview, setPreview] = useState(true);
  const count = enabled.filter(Boolean).length;

  function flip(index: number) {
    const next = enabled.map((on, i) => (i === index ? !on : on));
    setEnabled(next);
    if (!next.includes(true)) onAllOff();
  }

  return (
    <section className="demo wrap" id="aliases" aria-labelledby="demo-title">
      <div className="explanation">
        <h2 id="demo-title">A different address for every site</h2>
        <p>
          Every alias lands in the same inbox. When one starts collecting spam,
          switch it off and the rest keep working.
        </p>
        <small>Interactive demo · No real mail is sent</small>
      </div>
      <div className="diagram">
        <fieldset>
          <legend className="sr-only">Sample aliases</legend>
          {aliases.map(({ name, icon }, index) => (
            <label key={name} className="alias" htmlFor={`alias-${name}`}>
              <Icon name={icon} />
              <span>{name}@alias.example</span>
              <Switch
                id={`alias-${name}`}
                checked={enabled[index]}
                onChange={() => flip(index)}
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
          {aliases.map(({ name, route }, index) =>
            enabled[index] ? (
              <g key={name}>
                <path d={route} strokeDasharray="5 4" />
                {motionAllowed && <Delivery index={index} paused={paused} />}
              </g>
            ) : null,
          )}
          {count > 0 && <path className="arrow" d="M84 100H118m-7-7 7 7-7 7" />}
        </svg>
        <div className="inbox">
          <Icon name="inbox" size={32} />
          <strong>Your inbox</strong>
          <p aria-live="polite">
            <span key={count}>
              {count === 0
                ? "All aliases off"
                : `${count} active ${count === 1 ? "alias" : "aliases"}`}
            </span>
          </p>
          <Button
            variant="quiet"
            size="small"
            className="preview-toggle"
            aria-expanded={preview}
            aria-controls="inbox-preview"
            onClick={() => setPreview((open) => !open)}
          >
            {preview ? "Hide preview" : "Preview inbox"}
            <Flap size={18} />
          </Button>
        </div>
      </div>
      <div id="inbox-preview" className="preview" hidden={!preview}>
        {preview && (
          <div ref={revealPreview}>
            <h3>Sample messages</h3>
            {count === 0 ? (
              <p>Turn on an alias to see its messages here.</p>
            ) : (
              <ul>
                {aliases.map(({ name, icon, subject }, index) =>
                  enabled[index] ? (
                    <li key={name}>
                      <Icon name={icon} />
                      <strong>{subject}</strong>
                      <span>To {name}@alias.example</span>
                    </li>
                  ) : null,
                )}
              </ul>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
