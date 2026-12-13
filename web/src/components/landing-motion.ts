import { inView } from "motion";
import { animate } from "motion/mini";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const motionQuery = "(prefers-reduced-motion: no-preference)";
function canAnimate() {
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
      ease: [0.22, 1, 0.36, 1],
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
