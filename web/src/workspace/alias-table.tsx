import { type FormEvent, useState } from "react";

import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Select } from "../components/ui/select";
import { Switch } from "../components/ui/switch";
import type { Alias, Mail } from "../sample-mail";
import { Engraving } from "./paper";

const namePattern = /^[a-z0-9](?:[a-z0-9._-]{0,62}[a-z0-9])?$/;

export function AliasTable({
  aliases,
  mail,
  domains,
  onChange,
}: {
  aliases: Alias[];
  mail: Mail[];
  domains: string[];
  onChange: (aliases: Alias[]) => void;
}) {
  const [name, setName] = useState("");
  const [domain, setDomain] = useState(domains[0]);
  const [error, setError] = useState("");
  const typed = name.trim().toLowerCase();

  function edit(address: string, change: Partial<Alias>) {
    onChange(
      aliases.map((item) =>
        item.address === address ? { ...item, ...change } : item,
      ),
    );
  }

  function add(event: FormEvent) {
    event.preventDefault();
    const address = `${typed}@${domain}`;
    if (!namePattern.test(typed)) {
      setError("Use letters, numbers, dots or dashes, such as shop.");
      return;
    }
    if (aliases.some((item) => item.address === address)) {
      setError(`${address} already exists.`);
      return;
    }
    onChange([...aliases, { address, use: "", on: true }]);
    setName("");
  }

  return (
    <div className="page-body">
      <header className="cover">
        <Engraving />
        <h1>Aliases</h1>
      </header>
      <p>
        Give each site its own address. Switch one off when it starts collecting
        spam.
      </p>
      <table className="alias-table">
        <thead>
          <tr>
            <th scope="col">Address</th>
            <th scope="col">Used for</th>
            <th scope="col">Received</th>
            <th scope="col">On</th>
          </tr>
        </thead>
        <tbody>
          {aliases.map(({ address, use, on }) => (
            <tr key={address} data-off={!on}>
              <th scope="row">{address}</th>
              <td>
                <input
                  aria-label={`What ${address} is used for`}
                  placeholder="Add a note"
                  value={use}
                  onChange={({ target }) =>
                    edit(address, { use: target.value })
                  }
                />
              </td>
              <td>
                {
                  mail.filter((item) => item.alias === address && !item.sent)
                    .length
                }
              </td>
              <td>
                <Switch
                  aria-label={address}
                  checked={on}
                  onChange={() => edit(address, { on: !on })}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <form className="alias-form" onSubmit={add} noValidate>
        <label htmlFor="alias-name">New alias</label>
        <div>
          <Input
            id="alias-name"
            value={name}
            ready={namePattern.test(typed)}
            placeholder="shop"
            autoCapitalize="none"
            autoComplete="off"
            spellCheck={false}
            aria-invalid={Boolean(error)}
            aria-describedby="alias-note"
            onChange={({ target }) => {
              setName(target.value);
              setError("");
            }}
          />
          <Select
            id="alias-domain"
            aria-label="Domain"
            options={domains}
            formatLabel={(item) => `@${item}`}
            value={domain}
            onChange={(item) => {
              setDomain(item);
              setError("");
            }}
          />
          <Button type="submit">Add</Button>
        </div>
        <p id="alias-note" aria-live="polite">
          {error}
        </p>
      </form>
    </div>
  );
}
