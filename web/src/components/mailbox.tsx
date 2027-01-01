import { animate } from "motion/mini";
import mailbox from "../mailbox.webp";
import { Icon } from "./icon";
import { enter, useLoop } from "./landing-motion";
import { Button } from "./ui/button";

// One letter's trip, in seconds. The second letter runs half a trip behind.
const trip = 9;
const glide = 4.5;
const landing = 4.95;
// Start with a letter already in the air.
const headStart = 1.2;

function smooth(from: number, to: number, value: number) {
  const x = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return x * x * (3 - 2 * x);
}

function flyLetters(scene: SVGSVGElement) {
  const route = scene.querySelector(".flight-path");
  if (!(route instanceof SVGPathElement)) return [];
  // Sample the curve once in illustration coordinates, even on small screens.
  const length = route.getTotalLength();
  const frames = Array.from({ length: 181 }, (_, i) => {
    const time = (i / 180) * trip;
    const along = Math.min(1, time / glide);
    const point = route.getPointAtLength(
      length * (along + smooth(0, 1, along)) * 0.5,
    );
    // Gravity, one small bounce, then room for the next letter.
    const fall = Math.min(1, Math.max(0, time - glide) / (landing - glide));
    const bounce = Math.max(0, time - landing) / 0.4;
    const y =
      point.y +
      fall * fall * 31 -
      (bounce < 1 ? Math.sin(bounce * Math.PI) * 6 : 0) +
      smooth(6.4, 7.6, time) * 48;
    const inside = smooth(0.72, 1, along);
    const flutter = 20 * Math.sin(along * Math.PI * 3 - 1);
    const tilt = flutter * (1 - inside) + 13 * inside;
    // Turn edge-on through the loop, and shrink into the distance.
    const turn = 1 - 0.45 * Math.sin(smooth(0.2, 0.72, along) * Math.PI) ** 2;
    const size = (0.3 + 0.7 * smooth(0, 0.5, time)) * (1 - 0.26 * inside);
    return `translate(${point.x}px, ${y}px) rotate(${tilt}deg) scale(${size * turn}, ${size})`;
  });
  const letters = Array.from(scene.querySelectorAll(".letter"), (letter, i) =>
    animate(
      letter,
      { transform: frames, opacity: [0, 1, 1] },
      {
        duration: trip,
        delay: -headStart - (i * trip) / 2,
        ease: "linear",
        repeat: Infinity,
        opacity: { inherit: true, times: [0, 0.03, 1] },
      },
    ),
  );
  const flag = scene.parentElement?.querySelector(".flag");
  if (!flag) return letters;
  // Two letters per trip, so the flag kicks once every half trip.
  const beat = trip / 2;
  const kick = (landing % beat) / beat;
  return [
    ...letters,
    animate(
      flag,
      { transform: flagKick.map((angle) => `rotate(${angle}deg)`) },
      {
        duration: beat,
        delay: -headStart,
        ease: "easeInOut",
        repeat: Infinity,
        times: [0, kick, kick + 0.03, kick + 0.07, kick + 0.11, kick + 0.15, 1],
      },
    ),
  ];
}

const flagKick = [0, 0, -8, 5, -2.5, 0, 0];

// Match the engraving's entrance without touching the flag's own transform.
function appear(image: HTMLImageElement) {
  image.animate(
    { opacity: [0, 1], translate: ["0 12px", "0 0"] },
    { duration: 420, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
  );
}

// Throw a handful of letters out of the open door.
function burst(scene: Element | null | undefined) {
  // Layered over the flag's loop, which carries on underneath.
  scene?.querySelector(".flag")?.animate(
    {
      transform: [0, -14, 9, -5, 2, 0].map((angle) => `rotate(${angle}deg)`),
    },
    { duration: 800, easing: "ease-out" },
  );
  scene?.querySelectorAll(".burst").forEach((letter, index) => {
    const x = 90 + index * 62;
    const turn = (index - 2) * 24;
    animate(
      letter,
      {
        transform: [
          "translate(268px, 118px) rotate(0deg) scale(0.3)",
          `translate(${(255 + x) / 2}px, ${20 + index * 6}px) rotate(${turn}deg) scale(1)`,
          `translate(${x}px, 390px) rotate(${turn * 2.5}deg) scale(1)`,
        ],
        opacity: [0, 1, 1, 0],
      },
      {
        duration: 1.5,
        delay: index * 0.07,
        ease: ["easeOut", "easeIn"],
        opacity: { inherit: true, times: [0, 0.08, 0.88, 1] },
      },
    );
  });
}

function MailFlight({ paused }: { paused: boolean }) {
  const ref = useLoop(flyLetters, paused);
  return (
    <svg ref={ref} className="flight" aria-hidden="true" viewBox="0 0 600 400">
      <defs>
        <pattern
          id="hatching"
          width="3"
          height="3"
          patternUnits="userSpaceOnUse"
        >
          <path d="M0 3 3 0" stroke="currentColor" strokeWidth="0.65" />
        </pattern>
        <g
          id="envelope"
          stroke="currentColor"
          strokeLinejoin="round"
          strokeWidth="1.6"
        >
          <rect x="-27" y="-17" width="54" height="34" fill="var(--paper)" />
          <path d="M-27-17 0 5 27-17V17L0-2-27 17Z" fill="url(#hatching)" />
          <path d="M-27 17 0-3 27 17Z" fill="var(--paper)" />
          <path
            d="M-27 17 0-3 27 17 0 2Z"
            fill="url(#hatching)"
            stroke="none"
          />
          <path
            d="M-27-17 0 9 27-17Z"
            fill="url(#hatching)"
            strokeWidth="0.6"
          />
          <path d="M-27-17 0 5 27-17Z" fill="var(--paper)" />
          <path d="M-26-16 0 2 26-16" fill="none" strokeWidth="0.45" />
        </g>
      </defs>
      <path
        className="flight-path"
        d="M36 164C12 26 184 12 163 77C146 130 95 112 118 66C134 32 190 60 222 92S262 96 270 112"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeDasharray="6 5"
      />
      {/* Everything except the stacked envelopes and the box beyond the
          opening, so letters drop in behind them. */}
      <clipPath id="mailbox-opening">
        <path
          clipRule="evenodd"
          d="M-60-60H341V460H-60ZM183 250 201 178 214 178 218 149 249 155 251 133 341 157V262H183Z"
        />
      </clipPath>
      <g clipPath="url(#mailbox-opening)">
        <use className="letter" href="#envelope" opacity="0" />
        <use className="letter" href="#envelope" opacity="0" />
      </g>
      {[0, 1, 2, 3, 4].map((letter) => (
        <use key={letter} className="burst" href="#envelope" opacity="0" />
      ))}
    </svg>
  );
}

export function Mailbox({
  motionAllowed,
  paused,
  onToggle,
  onOpen,
}: {
  motionAllowed: boolean;
  paused: boolean;
  onToggle: () => void;
  onOpen: () => void;
}) {
  const label = paused ? "Resume animations" : "Pause animations";
  return (
    <div className="mailbox">
      <svg width="0" height="0" aria-hidden="true" className="engraving-filter">
        <defs>
          <filter id="night-ink" colorInterpolationFilters="sRGB">
            {/* Map the original ink density to muted cobalt; paper becomes black
                and disappears under screen blending, preserving the fine hatching. */}
            <feColorMatrix
              type="matrix"
              values="
              -.068 -.229 -.023 0 .32
              -.096 -.322 -.032 0 .45
              -.153 -.515 -.052 0 .72
              0 0 0 1 0"
            />
          </filter>
        </defs>
      </svg>
      <img
        className="engraving"
        src={mailbox}
        width="1536"
        height="1024"
        fetchPriority="high"
        onLoad={(event) => enter(event.currentTarget)}
        alt=""
      />
      <button
        type="button"
        className="mailbox-door"
        aria-label="Open the mailbox"
        onClick={(event) => {
          burst(event.currentTarget.parentElement);
          onOpen();
        }}
      />
      {motionAllowed && (
        <>
          {/* The flag moves on its own layer. The first copy fills the gap it
              leaves with the curve of the box beside it. */}
          <img
            className="engraving flag-gap"
            src={mailbox}
            alt=""
            onLoad={(event) => appear(event.currentTarget)}
          />
          <img
            className="engraving flag"
            src={mailbox}
            alt=""
            onLoad={(event) => appear(event.currentTarget)}
          />
          <MailFlight paused={paused} />
          <Button
            variant="quiet"
            size="icon"
            className="playback"
            aria-label={label}
            title={label}
            onClick={onToggle}
          >
            <Icon name={paused ? "play" : "pause"} size={16} />
          </Button>
        </>
      )}
    </div>
  );
}
