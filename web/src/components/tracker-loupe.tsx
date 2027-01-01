import { type PointerEvent, useEffect, useRef, useState } from "react";
import { Icon } from "./icon";
import { Badge } from "./ui/badge";
import { Tag } from "./ui/tag";

const finds = [
  [
    "Hidden pixel",
    "A picture one pixel wide. Loading it tells the sender when you opened the message and which IP address you used.",
  ],
  [
    "Tagged link",
    "The link passes through a counter first and carries your ID, so the sender knows it was you who clicked.",
  ],
  [
    "Remote logo",
    "An ordinary picture can report back too. This one loads from the sender’s server with your ID in its address.",
  ],
] as const;

// Both layers share one layout, so what the glass shows lines up with the page.
function Letter({ lit = false }: { lit?: boolean }) {
  return (
    <div className={lit ? "sheet sheet-lit" : "sheet"} aria-hidden={lit}>
      <div className="sheet-logo" data-find="2">
        <Icon name="newspaper" size={28} />
        <strong>The Slow Letter</strong>
        {lit && <code>logo.png?id=maya-4471</code>}
      </div>
      <h3>Six good things to read this Sunday</h3>
      <p>
        Hello Maya. This week: a lighthouse keeper’s diary, the last typewriter
        repair shop in Lisbon, and a case for taking the long way home.
      </p>
      <p className="sheet-link">
        <span data-find="1">Read the full issue</span>
        {lit && <code>click?id=maya-4471</code>}
      </p>
      <p className="sheet-end">
        See you next week.
        {lit && (
          <span className="sheet-pixel">
            <span data-find="0" />
            <code>open.gif?id=maya-4471</code>
          </span>
        )}
      </p>
    </div>
  );
}

export function TrackerLoupe() {
  const [selected, setSelected] = useState(0);
  const desk = useRef<HTMLDivElement>(null);

  function spot(index: number) {
    const mark = desk.current?.querySelector(
      `.sheet-lit [data-find="${index}"]`,
    );
    if (!desk.current || !mark) return { x: 0, y: 0 };
    const page = desk.current.getBoundingClientRect();
    const box = mark.getBoundingClientRect();
    return {
      x: box.left - page.left + Math.min(box.width / 2, 90),
      y: box.top - page.top + box.height / 2,
    };
  }

  function place({ x, y }: { x: number; y: number }) {
    desk.current?.style.setProperty("--x", `${x}px`);
    desk.current?.style.setProperty("--y", `${y}px`);
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: spot and place read only the ref
  useEffect(() => {
    const rest = () => {
      // A glass in someone's hand stays there.
      if (!desk.current?.hasAttribute("data-held")) place(spot(selected));
    };
    rest();
    document.fonts?.ready.then(rest);
    window.addEventListener("resize", rest);
    return () => window.removeEventListener("resize", rest);
  }, [selected]);

  function move(event: PointerEvent<HTMLDivElement>) {
    const page = event.currentTarget.getBoundingClientRect();
    const at = { x: event.clientX - page.left, y: event.clientY - page.top };
    event.currentTarget.dataset.held = "";
    place(at);
    const near = finds.findIndex((_, index) => {
      const mark = spot(index);
      return Math.hypot(mark.x - at.x, mark.y - at.y) < 64;
    });
    if (near >= 0) setSelected(near);
  }

  function release() {
    delete desk.current?.dataset.held;
    place(spot(selected));
  }

  return (
    <section
      className="wrap trackers"
      id="trackers"
      aria-labelledby="trackers-title"
    >
      <div
        className="desk"
        ref={desk}
        onPointerMove={move}
        onPointerLeave={release}
        onPointerCancel={release}
      >
        <Letter />
        <Letter lit />
        <div className="loupe" aria-hidden="true" />
      </div>
      <div className="trackers-copy">
        <h2 id="trackers-title">Some mail watches you open it</h2>
        <p>
          Many newsletters report back when you open them. Move the glass over
          this sample, or pick a tracker to find it.
        </p>
        <ul aria-label="Trackers in the sample">
          {finds.map(([name], index) => (
            <Tag
              key={name}
              label={name}
              selected={index === selected}
              onSelect={() => setSelected(index)}
            />
          ))}
        </ul>
        <p className="trackers-note" aria-live="polite">
          {finds[selected][1]}
        </p>
        <p className="trackers-plan">
          <Badge>Planned</Badge> Mailonym will keep remote images and pixels
          out.
        </p>
      </div>
    </section>
  );
}
