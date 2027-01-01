// Every shared component in every state, for development builds only.
import { type ReactNode, useState } from "react";
import { Link } from "react-router";

import { Engraved } from "./components/engraved";
import { Flap, Icon, type IconName, iconNames } from "./components/icon";
import { thunk, tilt } from "./components/landing-motion";
import { ThemeToggle } from "./components/theme-toggle";
import { Badge } from "./components/ui/badge";
import { Button, buttonVariants } from "./components/ui/button";
import { Input } from "./components/ui/input";
import { Select } from "./components/ui/select";
import { Switch } from "./components/ui/switch";
import { Tag } from "./components/ui/tag";
import "./preview.css";

const colors = [
  ["Cobalt", "--color-primary"],
  ["Cobalt, pressed", "--color-primary-hover"],
  ["Ink", "--color-ink"],
  ["Muted ink", "--muted"],
  ["Line", "--color-line"],
  ["Paper", "--paper"],
  ["Surface", "--surface"],
  ["Soft", "--soft"],
];

// Kept outside the page, so typing elsewhere does not stamp the mark again.
function press(mark: HTMLDivElement | null) {
  if (mark) return thunk(mark);
}

function Specimen({
  title,
  note,
  children,
}: {
  title: string;
  note: string;
  children: ReactNode;
}) {
  return (
    <section className="specimen">
      <div>
        <h2>{title}</h2>
        <p>{note}</p>
      </div>
      <div className="specimen-body">{children}</div>
    </section>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="specimen-row">
      <small>{label}</small>
      <div>{children}</div>
    </div>
  );
}

export function ComponentPreview() {
  const [busy, setBusy] = useState(false);
  const [starred, setStarred] = useState(true);
  const [on, setOn] = useState(true);
  const [tag, setTag] = useState("juniper.example");
  const [domain, setDomain] = useState("fernpress.example");
  const [sender, setSender] = useState("hello@juniper.example");
  const [marks, setMarks] = useState(0);

  return (
    <div className="product-page">
      <header className="product-top wrap">
        <Link to="/" className="brand">
          <img src="/mailonym.svg" alt="" width="36" height="34" />
          Mailonym
        </Link>
        <div className="product-top-actions">
          <ThemeToggle />
          <Link to="/login" className={buttonVariants("outline", "small")}>
            Sign in
          </Link>
        </div>
      </header>
      <main className="wrap specimens">
        <h1>Components</h1>
        <p>
          The real components, so a change in the code shows here. Hover, press
          and tab through them. This page is left out of production builds.
        </p>

        <Specimen
          title="Buttons"
          note="One stamp per view for the main action. Envelopes for the rest, and quiet tools inside panels. Pressing any of them leaves a cancellation mark."
        >
          <Row label="Primary">
            <Button>
              Try the demo <Icon name="arrow-right" />
            </Button>
            <Button size="small">Small</Button>
            <Button disabled>Disabled</Button>
            <Button
              aria-busy={busy}
              disabled={busy}
              onClick={() => {
                setBusy(true);
                setTimeout(() => setBusy(false), 2400);
              }}
            >
              {busy ? "Sending link…" : "Show busy"}
            </Button>
          </Row>
          <Row label="Outline">
            <Button variant="outline">Run it locally</Button>
            <Button variant="outline" size="small">
              <Icon name="archive" size={16} /> Archive
            </Button>
            <Button
              variant="outline"
              size="small"
              aria-pressed={starred}
              onClick={() => setStarred(!starred)}
            >
              <Icon name="star" size={16} /> Star
            </Button>
            <Button variant="outline" disabled>
              Disabled
            </Button>
          </Row>
          <Row label="Quiet">
            <Button variant="quiet" size="small">
              <Icon name="undo" size={16} /> Undo
            </Button>
            <Button variant="quiet" size="icon" aria-label="Close">
              <Icon name="x" />
            </Button>
            <Button variant="quiet" size="icon" aria-label="Menu">
              <Icon name="menu" />
            </Button>
          </Row>
        </Specimen>

        <Specimen
          title="Fields"
          note="An address line. Ink runs along it on focus, and a valid address is postmarked."
        >
          <div className="specimen-fields">
            <label htmlFor="sample-email">
              Email address
              <Input
                id="sample-email"
                type="email"
                placeholder="you@example.com"
              />
            </label>
            <label htmlFor="sample-domain">
              Domain
              <Input
                id="sample-domain"
                value={domain}
                ready={domain.includes(".")}
                onChange={({ target }) => setDomain(target.value)}
              />
            </label>
            <div>
              <label htmlFor="sample-sender">From</label>
              <Select
                id="sample-sender"
                options={["hello@juniper.example", "orders@fernpress.example"]}
                value={sender}
                onChange={setSender}
              />
            </div>
            <label htmlFor="sample-invalid">
              With an error
              <Input
                id="sample-invalid"
                defaultValue="juniper"
                aria-invalid="true"
              />
            </label>
            <label>
              Search
              <span className="field">
                <Icon name="search" size={18} />
                <input type="search" placeholder="Search" />
              </span>
            </label>
          </div>
        </Specimen>

        <Specimen
          title="Switch"
          note="The letter slides across. It works with Space and keeps the switch role."
        >
          <Row label={on ? "On" : "Off"}>
            <Switch
              aria-label="Sample alias"
              checked={on}
              onChange={() => setOn(!on)}
            />
          </Row>
        </Specimen>

        <Specimen
          title="Tags and status"
          note="A tag picks one of several. Status labels use more ink the closer something is to done."
        >
          <ul className="domain-list" aria-label="Sample tags">
            {["juniper.example", "fernpress.example"].map((label) => (
              <Tag
                key={label}
                label={label}
                selected={tag === label}
                onSelect={() => setTag(label)}
                onRemove={() => {}}
              />
            ))}
          </ul>
          <Row label="Status">
            <Badge ink="full">Works today</Badge>
            <Badge ink="half">In progress</Badge>
            <Badge>Planned</Badge>
          </Row>
        </Specimen>

        <Specimen
          title="Disclosure, links and keys"
          note="The flap lifts when the answer is open."
        >
          <details>
            <summary>
              What is an email alias? <Flap />
            </summary>
            <p>A second address that points to your inbox.</p>
          </details>
          <a className="text-link" href="#top">
            Local setup guide <Icon name="arrow-up-right" />
          </a>
          <Row label="Keys">
            <kbd>J</kbd> <kbd>K</kbd> <kbd>/</kbd>
          </Row>
        </Specimen>

        <Specimen
          title="Stamps and marks"
          note="Keep these for rewards and proof, never for decoration around a form."
        >
          <div className="specimen-marks">
            <div className="stamp" {...tilt}>
              <strong>$0</strong>
              <span>Any domain</span>
            </div>
            <div className="stamp">
              <Icon name="moon" size={32} />
              <span>Mailonym</span>
            </div>
            <div className="stamp-gap" />
            <div key={marks} className="paid-mark" ref={press}>
              Postage paid
            </div>
            <Button
              variant="outline"
              size="small"
              onClick={() => setMarks(marks + 1)}
            >
              Stamp it again
            </Button>
          </div>
        </Specimen>

        <Specimen
          title="Type"
          note="Two families. Times for the name, headings and addresses, DM Sans for everything else. No italics: a phrase that needs weight is engraved."
        >
          <h1>
            Every address. <Engraved>One inbox.</Engraved>
          </h1>
          <h2>Every domain you own, for free</h2>
          <p>Mail for your own domains sits next to the accounts you have.</p>
          <small>In development. The demos here use sample mail.</small>
        </Specimen>

        <Specimen title="Color" note="One ink on paper, in both themes.">
          <ul className="swatches">
            {colors.map(([name, token]) => (
              <li key={token}>
                <span style={{ background: `var(${token})` }} />
                {name}
                <small>{token}</small>
              </li>
            ))}
          </ul>
        </Specimen>

        <Specimen title="Icons" note="Lucide, plus the GitHub mark.">
          <ul className="icon-sheet">
            {iconNames.map((name: IconName) => (
              <li key={name}>
                <Icon name={name} />
                <small>{name}</small>
              </li>
            ))}
          </ul>
        </Specimen>
      </main>
    </div>
  );
}
