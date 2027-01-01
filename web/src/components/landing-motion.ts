import { inView } from "motion";
import { animate } from "motion/mini";
import {
  type PointerEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

const motionQuery = "(prefers-reduced-motion: no-preference)";
export function canAnimate() {
  return (
    typeof Element.prototype.animate === "function" &&
    typeof window.IntersectionObserver === "function" &&
    window.matchMedia?.(motionQuery).matches === true
  );
}

function subscribe(listener: () => void) {
  const media = window.matchMedia?.(motionQuery);
  media?.addEventListener("change", listener);
  return () => media?.removeEventListener("change", listener);
}

const settle = [0.22, 1, 0.36, 1] as const;

export function useMotionAllowed() {
  return useSyncExternalStore(subscribe, canAnimate);
}

export function enter(
  elements: Element | Element[],
  duration = 0.42,
  rise = 12,
) {
  if (!canAnimate()) return;
  const animation = animate(
    elements,
    {
      opacity: [0, 1],
      transform: [`translateY(${rise}px)`, "none"],
    },
    {
      duration,
      delay: (index) => index * 0.05,
      ease: settle,
    },
  );
  return () => animation.cancel();
}

export function enterHero(copy: HTMLDivElement | null) {
  if (copy) return enter(Array.from(copy.children));
}

// Keep the playback position when paused or scrolled away.
export function useLoop<T extends SVGElement>(
  start: (node: T) => ReturnType<typeof animate>[],
  paused: boolean,
) {
  const ref = useRef<T>(null);
  const [visible, setVisible] = useState(false);
  const controls = useRef<ReturnType<typeof animate>[]>([]);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observe = inView(node, () => {
      setVisible(true);
      return () => setVisible(false);
    });
    return () => {
      observe();
      for (const animation of controls.current) animation.cancel();
      controls.current = [];
    };
  }, []);

  useEffect(() => {
    if (!visible || paused) {
      for (const animation of controls.current) animation.pause();
    } else if (!controls.current.length && ref.current) {
      controls.current = start(ref.current);
    } else {
      for (const animation of controls.current) animation.play();
    }
  }, [visible, paused, start]);
  return ref;
}

export function traceRoute(path: SVGPathElement) {
  return [
    animate(
      path,
      { strokeDashoffset: ["0", "-1"], opacity: [0, 1, 1, 0] },
      {
        duration: 2.8,
        delay: -Number(path.dataset.index) * 0.9,
        repeat: Infinity,
        ease: "linear",
        opacity: { inherit: true, times: [0, 0.1, 0.85, 1] },
      },
    ),
  ];
}

// Slide list rows from where they were to where they are after any re-render.
export function useFlip<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const spots = useRef(new Map<string, [number, number]>());
  useLayoutEffect(() => {
    // A hidden list has no positions, and Motion throws on unrendered rows.
    if (!ref.current?.offsetParent) return;
    const before = spots.current;
    spots.current = new Map();
    for (const row of ref.current.children) {
      if (!(row instanceof HTMLElement) || !row.dataset.id) continue;
      const { offsetLeft: left, offsetTop: top } = row;
      const from = before.get(row.dataset.id);
      spots.current.set(row.dataset.id, [left, top]);
      if (!before.size || !canAnimate()) continue;
      if (from === undefined) enter(row, 0.24, 8);
      else if (from[0] !== left || from[1] !== top)
        animate(
          row,
          {
            transform: [
              `translate(${from[0] - left}px, ${from[1] - top}px)`,
              "none",
            ],
          },
          { duration: 0.28, ease: settle },
        );
    }
  });
  return ref;
}

// A rubber stamp landing on paper.
export function thunk(mark: Element) {
  if (!canAnimate()) return;
  const animation = animate(
    mark,
    {
      opacity: [0, 1],
      transform: ["rotate(-4deg) scale(1.7)", "rotate(-12deg) scale(1)"],
    },
    { duration: 0.3, ease: [0.5, 0, 0.2, 1] },
  );
  return () => animation.cancel();
}

export function thunkInView(mark: Element | null) {
  if (!mark || !canAnimate()) return;
  return inView(mark, () => void thunk(mark), { amount: 0.8 });
}

// Lean an object toward a mouse. CSS reads the two angles.
export const tilt = {
  onPointerMove(event: PointerEvent<HTMLElement>) {
    if (event.pointerType !== "mouse" || !canAnimate()) return;
    const node = event.currentTarget;
    const box = node.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - 0.5;
    const y = (event.clientY - box.top) / box.height - 0.5;
    node.style.setProperty("--lean-x", `${(-y * 10).toFixed(2)}deg`);
    node.style.setProperty("--lean-y", `${(x * 10).toFixed(2)}deg`);
  },
  onPointerLeave(event: PointerEvent<HTMLElement>) {
    event.currentTarget.style.removeProperty("--lean-x");
    event.currentTarget.style.removeProperty("--lean-y");
  },
};
