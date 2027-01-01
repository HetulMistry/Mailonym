import type { Constraint } from "matter-js";
import { inView } from "motion";
import { type PointerEvent, useEffect, useRef } from "react";
import { Icon } from "./icon";
import { useMotionAllowed } from "./landing-motion";
import { Button, buttonVariants } from "./ui/button";

const post = [
  "shop@",
  "news@",
  "send",
  "bank@",
  "landlord@",
  "library@",
  "mail",
  "gym@",
  "dentist@",
  "school@",
  "globe",
  "taxes@",
  "forum@",
  "band@",
  "moon",
  "travel@",
] as const;
type Post = (typeof post)[number];
const isStamp = (item: Post) => !item.endsWith("@");

const step = 1000 / 60;
type Matter = typeof import("matter-js");

// Letters with weight. CSS draws them and the physics engine only moves them.
function pile(
  { Bodies, Body, Composite, Constraint, Engine, Sleeping }: Matter,
  room: HTMLElement,
) {
  const engine = Engine.create({ enableSleeping: true });
  const { clientWidth: width, clientHeight: height } = room;
  const wall = { isStatic: true };
  Composite.add(engine.world, [
    Bodies.rectangle(width / 2, height + 200, width + 800, 400, wall),
    Bodies.rectangle(-200, height - 3000, 400, 8000, wall),
    Bodies.rectangle(width + 200, height - 3000, 400, 8000, wall),
  ]);
  // Small screens hide the last few, and a hidden letter has no size.
  const letters = Array.from(room.children)
    .filter((node) => node instanceof HTMLElement)
    .filter((node) => node.offsetWidth > 0)
    .map((node) => ({
      node,
      body: Bodies.rectangle(0, 0, node.offsetWidth, node.offsetHeight, {
        restitution: 0.25,
        friction: 0.5,
        frictionAir: 0.012,
      }),
    }));
  Composite.add(
    engine.world,
    letters.map(({ body }) => body),
  );
  let hand: Constraint | undefined;
  let frame = 0;
  let last = 0;
  let owed = 0;

  function paint() {
    for (const { node, body } of letters) {
      const x = body.position.x - node.offsetWidth / 2;
      const y = body.position.y - node.offsetHeight / 2;
      node.style.transform = `translate(${x}px, ${y}px) rotate(${body.angle}rad)`;
    }
    room.dataset.ready = "";
  }

  function tick(now: number) {
    // Fixed steps, so a fast display does not speed up gravity.
    owed = Math.min(owed + now - last, step * 4);
    last = now;
    for (; owed >= step; owed -= step) Engine.update(engine, step);
    paint();
    const resting = !hand && letters.every(({ body }) => body.isSleeping);
    frame = resting ? 0 : requestAnimationFrame(tick);
  }

  function play() {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  function wake() {
    // A sleeping letter would hang in the air once its support moves.
    for (const { body } of letters) Sleeping.set(body, false);
    play();
  }

  function pour() {
    letters.forEach(({ body }, index) => {
      const across = 90 + ((index * 0.382) % 1) * Math.max(0, width - 180);
      Body.setPosition(body, { x: across, y: -80 - index * 45 });
      Body.setAngle(body, ((index * 0.7) % 1.4) - 0.7);
      Body.setVelocity(body, { x: 0, y: 0 });
      Body.setAngularVelocity(body, 0);
    });
  }

  function drop() {
    if (hand) Composite.remove(engine.world, hand);
    hand = undefined;
  }

  pour();
  return {
    play,
    pause() {
      cancelAnimationFrame(frame);
      frame = 0;
    },
    settle() {
      for (let i = 0; i < 600; i++) Engine.update(engine, step);
      paint();
    },
    pour() {
      drop();
      pour();
      wake();
    },
    grab(node: EventTarget, point: { x: number; y: number }) {
      const body = letters.find((letter) => letter.node === node)?.body;
      if (!body) return;
      drop();
      hand = Constraint.create({
        pointA: point,
        bodyB: body,
        pointB: {
          x: point.x - body.position.x,
          y: point.y - body.position.y,
        },
        length: 0,
        stiffness: 0.16,
        damping: 0.1,
      });
      Composite.add(engine.world, hand);
      wake();
    },
    carry(point: { x: number; y: number }) {
      if (hand) hand.pointA = point;
    },
    drop,
    stop() {
      cancelAnimationFrame(frame);
      Engine.clear(engine);
    },
  };
}

export function PostPile({ repository }: { repository: string }) {
  const room = useRef<HTMLDivElement>(null);
  const physics = useRef<ReturnType<typeof pile>>(undefined);
  const motionAllowed = useMotionAllowed();

  useEffect(() => {
    const node = room.current;
    if (!node || typeof window.IntersectionObserver !== "function") return;
    let visible = false;
    let gone = false;
    let matter: Matter | undefined;
    let width = 0;

    function build() {
      if (!matter || !node) return;
      physics.current?.stop();
      width = node.clientWidth;
      physics.current = pile(matter, node);
      if (!motionAllowed) physics.current.settle();
      else if (visible) physics.current.play();
    }
    // Phones change the window's height while scrolling. Only width matters.
    const resize = () => node.clientWidth !== width && build();

    const observe = inView(
      node,
      () => {
        visible = true;
        if (matter) {
          if (motionAllowed) physics.current?.play();
        } else
          import("matter-js")
            .then((module) => {
              if (gone) return;
              matter = module.default;
              build();
            })
            // The letters are decoration. Without them the section still reads.
            .catch(() => {});
        return () => {
          visible = false;
          physics.current?.pause();
        };
      },
      { amount: 0.3 },
    );
    window.addEventListener("resize", resize);
    return () => {
      gone = true;
      observe();
      window.removeEventListener("resize", resize);
      physics.current?.stop();
      physics.current = undefined;
    };
  }, [motionAllowed]);

  function point(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  }
  const drop = () => physics.current?.drop();

  return (
    <section className="wrap pile" aria-labelledby="pile-title">
      <div className="pile-copy">
        <h2 id="pile-title">The post office is still being built</h2>
        <p>
          Mailonym is open source. Follow the work or send a patch.
          {motionAllowed && " The letters are there to throw."}
        </p>
        <div className="hero-actions">
          <a className={buttonVariants()} href={repository}>
            <Icon name="github" /> View the source
          </a>
          {motionAllowed && (
            <Button variant="outline" onClick={() => physics.current?.pour()}>
              Tip the letters out again
            </Button>
          )}
        </div>
      </div>
      <div
        className="pile-room"
        ref={room}
        aria-hidden="true"
        onPointerDown={(event) => {
          if (!motionAllowed || event.button) return;
          physics.current?.grab(event.target, point(event));
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => physics.current?.carry(point(event))}
        onPointerUp={drop}
        onPointerCancel={drop}
      >
        {post.map((item) =>
          isStamp(item) ? (
            <div key={item} className="stamp">
              <Icon name={item as "mail"} size={30} />
              <span>Mailonym</span>
            </div>
          ) : (
            <div key={item} className="piece">
              {item}
            </div>
          ),
        )}
      </div>
    </section>
  );
}
