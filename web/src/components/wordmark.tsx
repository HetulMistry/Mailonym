import { inView } from "motion";
import { animate } from "motion/mini";
import { type PointerEvent, useEffect, useRef } from "react";
import { canAnimate } from "./landing-motion";

// Glyph, width in Times at 100px, and the height of its top edge. The i has no
// dot of its own, because the dot moves.
const glyphs = [
  ["M", 88.9, 4],
  ["a", 44.4, 24],
  ["ı", 27.8, 24],
  ["l", 27.8, 2],
  ["o", 50, 24],
  ["n", 50, 24],
  ["y", 50, 25],
  ["m", 77.8, 24],
] as const;
const tracking = -2.4;
const home = 2;
const radius = 5.3;

let edge = 1;
const letters = glyphs.map(([glyph, width, top]) => {
  const x = edge;
  edge += width + tracking;
  return { glyph, width, x, perch: { x: x + width / 2, y: top - radius - 1 } };
});
// Where the dot belongs when the word is at rest.
const rest = { x: letters[home].x + 13.5, y: 5.4 };

export function Wordmark() {
  const svg = useRef<SVGSVGElement>(null);
  const dot = useRef<SVGCircleElement>(null);
  const on = useRef(home);
  const tour = useRef<ReturnType<typeof setTimeout>>(undefined);

  function dip(index: number, depth: number, delay = 0) {
    const letter = svg.current?.querySelectorAll("text")[index];
    if (!letter) return;
    animate(
      letter,
      {
        transform: [0, depth, -depth * 0.3, 0].map((y) => `translateY(${y}px)`),
      },
      { duration: 0.45, delay, ease: "easeOut" },
    );
  }

  function hop(index: number, height = 14) {
    if (!dot.current || !canAnimate()) return;
    on.current = index;
    // Leave from wherever the dot is now, even halfway through a hop.
    const now = new DOMMatrix(getComputedStyle(dot.current).transform);
    const to = index === home ? rest : letters[index].perch;
    const arc = Array.from({ length: 17 }, (_, i) => {
      const t = i / 16;
      const x = now.e + (to.x - now.e) * t;
      const y = now.f + (to.y - now.f) * t - 4 * height * t * (1 - t);
      return `translate(${x}px, ${y}px)`;
    });
    const duration = 0.24 + height / 100;
    animate(dot.current, { transform: arc }, { duration, ease: "linear" });
    dip(index, 4, duration - 0.04);
  }

  function ripple(from: number) {
    letters.forEach((_, index) => {
      dip(index, 9, Math.abs(index - from) * 0.05);
    });
  }

  // The dot walks to the end of the word and leaps home, once, on first sight.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs once and reads only refs
  useEffect(() => {
    if (!svg.current || !canAnimate()) return;
    const stop = inView(
      svg.current,
      () => {
        stop();
        const step = (index: number) => {
          const last = index === letters.length;
          hop(last ? home : index, last ? 22 : 14);
          if (!last) tour.current = setTimeout(() => step(index + 1), 400);
        };
        step(home + 1);
      },
      { amount: 0.6 },
    );
    return () => {
      stop();
      clearTimeout(tour.current);
    };
  }, []);

  function letterAt(event: PointerEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * 400;
    return Math.max(0, letters.filter((letter) => letter.x <= x).length - 1);
  }

  return (
    <svg
      ref={svg}
      className="wordmark"
      viewBox="0 -14 400 108"
      aria-hidden="true"
      onPointerMove={(event) => {
        const index = letterAt(event);
        if (index === on.current) return;
        clearTimeout(tour.current);
        hop(index);
      }}
      onPointerDown={(event) => {
        clearTimeout(tour.current);
        const index = letterAt(event);
        hop(index, 22);
        if (canAnimate()) ripple(index);
      }}
      onPointerLeave={() => {
        clearTimeout(tour.current);
        if (on.current !== home) hop(home, 20);
      }}
    >
      {letters.map(({ glyph, width, x }) => (
        <text
          key={glyph}
          x={x}
          y="70"
          textLength={width}
          lengthAdjust="spacingAndGlyphs"
        >
          {glyph}
        </text>
      ))}
      <circle
        ref={dot}
        r={radius}
        style={{ transform: `translate(${rest.x}px, ${rest.y}px)` }}
      />
    </svg>
  );
}
