import type { ComponentProps } from "react";

export function Switch(props: ComponentProps<"input">) {
  return (
    <input
      type="checkbox"
      role="switch"
      data-slot="switch"
      className="switch"
      aria-checked={props.checked}
      {...props}
    />
  );
}
