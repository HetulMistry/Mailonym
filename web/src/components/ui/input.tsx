// Adapted from shadcn/ui's input. See public/licenses/shadcn.txt.
import type { ComponentProps } from "react";
import { Icon } from "../icon";

// A valid email address is postmarked. Other fields pass `ready` themselves.
export function Input({
  ready,
  ...props
}: ComponentProps<"input"> & { ready?: boolean }) {
  return (
    <span className="field">
      <input data-slot="input" data-ready={ready} {...props} />
      <span className="field-mark" aria-hidden="true">
        <Icon name="check" size={14} />
      </span>
    </span>
  );
}
