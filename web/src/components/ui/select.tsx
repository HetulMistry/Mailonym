import { lazy, Suspense } from "react";

type Choice = { value: string; label: string };
const ReactSelect = lazy(async () => {
  const { default: Select } = await import("react-select");
  return { default: Select<Choice, false> };
});

export function Select({
  id,
  options,
  value,
  onChange,
  formatLabel = (item) => item,
  "aria-label": label,
}: {
  id: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
  formatLabel?: (item: string) => string;
  "aria-label"?: string;
}) {
  const choices = options.map((item) => ({
    value: item,
    label: formatLabel(item),
  }));
  return (
    // react-select cancels every Escape, which would keep a dialog open.
    // biome-ignore lint/a11y/noStaticElementInteractions: only filters a key on its way to the input
    <div
      className="select"
      onKeyDownCapture={(event) => {
        if (
          event.key === "Escape" &&
          event.target instanceof Element &&
          event.target.getAttribute("aria-expanded") === "false"
        )
          event.stopPropagation();
      }}
    >
      <Suspense fallback={<span className="field">{formatLabel(value)}</span>}>
        <ReactSelect
          unstyled
          inputId={id}
          aria-label={label}
          classNamePrefix="select"
          classNames={{
            control: () => "field",
            menu: ({ placement }) => `select-menu-${placement}`,
          }}
          options={choices}
          value={choices.find((item) => item.value === value) ?? null}
          onChange={(next) => {
            if (next) onChange(next.value);
          }}
          menuPlacement="auto"
          tabSelectsValue={false}
        />
      </Suspense>
    </div>
  );
}
