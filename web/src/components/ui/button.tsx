// Adapted from shadcn/ui's New York button. See public/licenses/shadcn.txt.
import type { ComponentProps } from "react";

type Variant = "default" | "outline";

export function buttonVariants(variant: Variant = "default") {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-lg font-medium disabled:pointer-events-none disabled:opacity-50 [&_svg]:shrink-0";
  const colors =
    variant === "outline"
      ? "border border-line hover:border-ink"
      : "bg-primary text-white hover:bg-primary-hover";
  return `${base} ${colors} action`;
}

export function Button({
  variant,
  className = "",
  type = "button",
  ...props
}: ComponentProps<"button"> & { variant?: Variant }) {
  return (
    <button
      type={type}
      data-slot="button"
      className={`${buttonVariants(variant)} ${className}`}
      {...props}
    />
  );
}
