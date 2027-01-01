import type { ReactNode } from "react";

export function Badge({
  ink,
  children,
}: {
  ink?: "half" | "full";
  children: ReactNode;
}) {
  return (
    <span data-slot="badge" className="badge" data-ink={ink}>
      {children}
    </span>
  );
}
