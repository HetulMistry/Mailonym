import { animate } from "motion/mini";

import { canAnimate, thunk } from "../components/landing-motion";
import { accounts } from "../sample-mail";

export const inkOf = (address: string) =>
  accounts.find((item) => item.address === address)?.ink ?? "cobalt";

// A stamp in the ink of the account it reached. Reading the letter cancels it.
export function Stamp({
  name,
  account,
  read,
}: {
  name: string;
  account: string;
  read?: boolean;
}) {
  return (
    <span
      className="post-stamp"
      data-ink={inkOf(account)}
      data-read={read}
      aria-hidden="true"
    >
      {name[0].toUpperCase()}
    </span>
  );
}

export const Engraving = () => (
  <span className="cover-print" aria-hidden="true" />
);

export const press = (mark: Element | null) => (mark ? thunk(mark) : undefined);

const shelf = (view: string) =>
  document.querySelector(`.workspace aside:not([inert]) [data-view="${view}"]`);

export function bump(view: string) {
  const icon = shelf(view)?.querySelector("svg");
  if (!icon || !canAnimate()) return;
  animate(
    icon,
    { transform: ["none", "translateY(-4px) scale(1.25)", "none"] },
    { duration: 0.32, ease: "easeOut" },
  );
}

// A letter leaves the element and lands on its place in the sidebar.
export function fly(from: Element | null | undefined, view: string) {
  const target = shelf(view);
  if (!from?.getClientRects().length || !target || !canAnimate()) return;
  const start = from.getBoundingClientRect();
  const end = target.getBoundingClientRect();
  const letter = document.createElement("i");
  letter.className = "flying-letter";
  letter.style.left = `${start.left + Math.min(start.width / 2, 120)}px`;
  letter.style.top = `${start.top + Math.min(start.height / 2, 60)}px`;
  from.closest(".workspace")?.append(letter);
  const box = letter.getBoundingClientRect();
  const x = end.left + 10 - box.left;
  const y = end.top + 6 - box.top;
  animate(
    letter,
    {
      transform: [
        "scale(1.8) rotate(-4deg)",
        `translate(${x * 0.45}px, ${y * 0.45 - 70}px) scale(1.5) rotate(-14deg)`,
        `translate(${x}px, ${y}px) scale(0.6) rotate(0deg)`,
      ],
    },
    { duration: 0.5, ease: [0.45, 0, 0.3, 1] },
  ).then(() => {
    letter.remove();
    bump(view);
  });
}

// The marker behind the current place slides over from the last one.
let lastTop: number | undefined;
export function slideMarker(marker: HTMLElement | null) {
  if (!marker) return;
  const { top } = marker.getBoundingClientRect();
  if (lastTop !== undefined && lastTop !== top && canAnimate())
    animate(
      marker,
      { transform: [`translateY(${lastTop - top}px)`, "none"] },
      { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
    );
  lastTop = top;
}
