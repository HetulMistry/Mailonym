import { canAnimate } from "./landing-motion";

// Words cut as an engraving, then inked. A mouse lifts the ink around itself.
export function Engraved({ children }: { children: string }) {
  return (
    <span
      className="engraved"
      onPointerMove={({ currentTarget, clientX, clientY, pointerType }) => {
        if (pointerType !== "mouse" || !canAnimate()) return;
        const box = currentTarget.getBoundingClientRect();
        currentTarget.style.setProperty("--x", `${clientX - box.left}px`);
        currentTarget.style.setProperty("--y", `${clientY - box.top}px`);
        currentTarget.dataset.lifted = "";
      }}
      onPointerLeave={({ currentTarget }) => {
        delete currentTarget.dataset.lifted;
      }}
    >
      {children}
    </span>
  );
}
