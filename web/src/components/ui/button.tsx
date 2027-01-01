// Adapted from shadcn/ui's button. See public/licenses/shadcn.txt.
import type { ComponentProps } from "react";

type Variant = "primary" | "outline" | "quiet";
type Size = "default" | "small" | "icon";

// The look lives in controls.css, so links can wear it too.
export function buttonVariants(
  variant: Variant = "primary",
  size: Size = "default",
) {
  return `action action-${variant}${size === "default" ? "" : ` action-${size}`}`;
}

export function Button({
  variant,
  size,
  className = "",
  type = "button",
  ...props
}: ComponentProps<"button"> & { variant?: Variant; size?: Size }) {
  return (
    <button
      type={type}
      data-slot="button"
      className={`${buttonVariants(variant, size)} ${className}`}
      {...props}
    />
  );
}
