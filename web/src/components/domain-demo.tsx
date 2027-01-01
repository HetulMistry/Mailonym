import { type FormEvent, useState } from "react";
import { thunk, tilt } from "./landing-motion";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Tag } from "./ui/tag";

const domainPattern =
  /^(?=.{4,63}$)(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/;
const demoLimit = 6;

function clean(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/\/.*$/, "");
}

function press(mark: SVGSVGElement | null) {
  if (mark) return thunk(mark);
}

export function DomainDemo({
  onDomains,
}: {
  onDomains: (count: number) => void;
}) {
  const [domains, setDomains] = useState(["juniper.example"]);
  const [selected, setSelected] = useState(domains[0]);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const typed = clean(draft);
  const shown = domainPattern.test(typed) ? typed : selected;

  function add(event: FormEvent) {
    event.preventDefault();
    if (!domainPattern.test(typed)) {
      setError("Enter a domain such as example.com.");
      return;
    }
    setSelected(typed);
    setDraft("");
    setError("");
    if (domains.includes(typed)) return;
    if (domains.length === demoLimit) {
      setError(
        "The demo holds six. Mailonym will never charge you for a seventh.",
      );
      setSelected(selected);
      return;
    }
    setDomains([...domains, typed]);
    onDomains(domains.length + 1);
  }

  function remove(domain: string) {
    const rest = domains.filter((item) => item !== domain);
    setDomains(rest);
    setError("");
    if (domain === selected) setSelected(rest[0]);
  }

  const records = [
    ["MX", "@", `10 mail.${shown}`],
    ["TXT", "@", "v=spf1 mx -all"],
    ["TXT", "_dmarc", "v=DMARC1; p=quarantine"],
  ];

  return (
    <section
      className="wrap domains"
      id="domains"
      aria-labelledby="domains-title"
    >
      <div className="section-head">
        <h2 id="domains-title">Every domain you own, for free</h2>
        <p>
          Mailonym will run on your server, so the tenth domain costs the same
          as the first: nothing. Type one to see it on the envelope.
        </p>
      </div>
      <div className="domains-form">
        <form onSubmit={add} noValidate>
          <label htmlFor="domain">Your domain</label>
          <div>
            <Input
              id="domain"
              value={draft}
              ready={domainPattern.test(typed)}
              maxLength={80}
              inputMode="url"
              autoCapitalize="none"
              autoComplete="off"
              spellCheck={false}
              aria-invalid={Boolean(error)}
              aria-describedby="domain-note"
              onChange={({ target }) => {
                setDraft(target.value);
                setError("");
              }}
            />
            <Button type="submit">Add domain</Button>
          </div>
          <p id="domain-note" aria-live="polite">
            {error || "Stays in this page. Nothing is looked up or saved."}
          </p>
        </form>
        <ul className="domain-list" aria-label="Domains in the demo">
          {domains.map((domain) => (
            <Tag
              key={domain}
              label={domain}
              selected={domain === selected}
              onSelect={() => {
                setSelected(domain);
                setDraft("");
              }}
              onRemove={domains.length > 1 ? () => remove(domain) : undefined}
            />
          ))}
        </ul>
        <p className="domain-bill">
          <span>
            {domains.length} {domains.length === 1 ? "domain" : "domains"} × $0
          </span>
          <strong>$0 a month</strong>
        </p>
        <small>
          You still pay your registrar for the domain and your host for the
          server.
        </small>
      </div>
      <div className="domains-proof">
        <div className="letter-stage" {...tilt}>
          <div className="letter-front">
            <p className="letter-sender">
              Mailonym
              <br />
              Your own server
            </p>
            <div className="postage">
              <div className="stamp">
                <strong>$0</strong>
                <span>Any domain</span>
              </div>
              <svg
                key={selected}
                ref={press}
                className="postmark"
                viewBox="0 0 200 100"
                aria-hidden="true"
              >
                <path
                  id="postmark-ring"
                  d="M14 50a36 36 0 1 1 72 0a36 36 0 1 1-72 0"
                  stroke="none"
                />
                <circle cx="50" cy="50" r="46" />
                <circle cx="50" cy="50" r="28" />
                <text>
                  <textPath href="#postmark-ring">
                    {selected.slice(0, 26)}
                  </textPath>
                </text>
                <text x="50" y="55" textAnchor="middle">
                  MX 10
                </text>
                <path d="M98 30q12-8 24 0t24 0 24 0 24 0M98 43q12-8 24 0t24 0 24 0 24 0M98 56q12-8 24 0t24 0 24 0 24 0M98 69q12-8 24 0t24 0 24 0 24 0" />
              </svg>
            </div>
            <p className="letter-address">
              hello@
              <wbr />
              {shown}
            </p>
          </div>
        </div>
        <table className="records">
          <caption>Example DNS records you would add</caption>
          <thead>
            <tr>
              <th scope="col">Type</th>
              <th scope="col">Host</th>
              <th scope="col">Value</th>
            </tr>
          </thead>
          <tbody>
            {records.map(([type, host, value]) => (
              <tr key={host + type}>
                <td>{type}</td>
                <td>{host}</td>
                <td>{value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
