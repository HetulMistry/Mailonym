import { animate } from "motion/mini";
import mailbox from "../mailbox.webp";
import { Icon } from "./icon";
import { enter, useLoop } from "./landing-motion";
import { Button } from "./ui/button";

function flyLetters(scene: SVGSVGElement) {
  const route = scene.querySelector(".flight-path");
  if (!(route instanceof SVGPathElement)) return [];
  // Sample the curve once in illustration coordinates, even on small screens.
  const length = route.getTotalLength();
  const frames = Array.from({ length: 101 }, (_, i) => {
    const { x, y } = route.getPointAtLength((length * i) / 100);
    const tilt = 22 * Math.sin((i / 100) * Math.PI * 3 - 1);
    return `translate(${x}px, ${y}px) rotate(${tilt}deg)`;
  });
  return Array.from(scene.querySelectorAll(".letter"), (letter, index) =>
    animate(
      letter,
      { transform: frames, opacity: [0, 1, 1, 0] },
      {
        duration: 6,
        delay: -1.1 - index * 3,
        ease: "linear",
        repeat: Infinity,
        opacity: { inherit: true, times: [0, 0.09, 0.9, 1] },
      },
    ),
  );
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
        d="M36 164C12 26 184 12 163 77C146 130 95 112 118 66C145 15 205 95 249 177"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeDasharray="6 5"
      />
      <use
        className="letter"
        href="#envelope"
        transform="translate(60 42) rotate(-16)"
      />
      <use
        className="letter"
        href="#envelope"
        transform="translate(152 89) rotate(20)"
      />
    </svg>
  );
}

export function Mailbox({
  motionAllowed,
  paused,
  onToggle,
}: {
  motionAllowed: boolean;
  paused: boolean;
  onToggle: () => void;
}) {
  const label = paused ? "Resume animations" : "Pause animations";
  return (
    <div className="mailbox">
      <svg width="0" height="0" aria-hidden="true" className="engraving-filter">
        <defs>
          <filter id="night-ink" colorInterpolationFilters="sRGB">
            {/* Map the original ink density to muted cobalt; paper becomes black
                and disappears under screen blending, preserving the fine hatching. */}
            <feColorMatrix type="matrix" values="
              -.068 -.229 -.023 0 .32
              -.096 -.322 -.032 0 .45
              -.153 -.515 -.052 0 .72
              0 0 0 1 0" />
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
      {motionAllowed && (
        <>
          <MailFlight paused={paused} />
          <Button
            variant="outline"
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
