import { animate } from "motion/mini";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "./icon";
import { enter, thunk, tilt, useMotionAllowed } from "./landing-motion";
import { Button } from "./ui/button";

const stamps = [
  ["door", "First class", "mail", "Open the mailbox at the top of the page."],
  ["domains", "Landlord", "globe", "Put three domains on the envelope."],
  ["undo", "Return to sender", "undo", "Archive a message, then undo it."],
  ["silence", "Dead letter", "mail-x", "Switch off every alias."],
  ["night", "Night mail", "moon", "Switch the page to dark mode."],
  [
    "airmail",
    "Airmail",
    "send",
    "Type airmail, or search the sample inbox for it.",
  ],
] as const satisfies readonly (readonly [string, string, IconName, string])[];

export type StampId = (typeof stamps)[number][0];
const key = "mailonym-stamps";

function load(): StampId[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    return stamps
      .map(([id]) => id)
      .filter((id) => Array.isArray(saved) && saved.includes(id));
  } catch {
    return [];
  }
}

function save(found: StampId[]) {
  try {
    localStorage.setItem(key, JSON.stringify(found));
  } catch {
    // Private browsing can disable storage. The album then lasts one visit.
  }
}

export function useStamps() {
  const [found, setFound] = useState(load);
  const [latest, setLatest] = useState<StampId>();
  const current = useRef(found);

  const collect = useCallback((id: StampId) => {
    if (current.current.includes(id)) return;
    current.current = [...current.current, id];
    save(current.current);
    setFound(current.current);
    setLatest(id);
  }, []);

  function reset() {
    current.current = [];
    save([]);
    setFound([]);
    setLatest(undefined);
  }

  return {
    found,
    latest,
    collect,
    reset,
    dismiss: useCallback(() => setLatest(undefined), []),
  };
}

export function StampAlbum({
  stamps: { found, latest, reset, dismiss },
}: {
  stamps: ReturnType<typeof useStamps>;
}) {
  const album = useRef<HTMLDialogElement>(null);
  const complete = found.length === stamps.length;
  const name = stamps.find(([id]) => id === latest)?.[1];

  useEffect(() => {
    if (!latest) return;
    const timer = setTimeout(dismiss, 7000);
    return () => clearTimeout(timer);
  }, [latest, dismiss]);

  function open() {
    dismiss();
    album.current?.showModal();
  }

  return (
    <>
      <button type="button" className="album-open" onClick={open}>
        {found.length} of {stamps.length} stamps found
      </button>
      <div className="stamp-toast" aria-live="polite">
        {name && (
          <div
            key={latest}
            ref={(node) => {
              if (node) return enter(node, 0.3, 16);
            }}
          >
            <p>
              <strong>{complete ? "Album complete" : "Stamp found"}</strong>
              {name}
            </p>
            <Button variant="outline" size="small" onClick={open}>
              Open album
            </Button>
          </div>
        )}
      </div>
      <dialog
        ref={album}
        className="album"
        aria-labelledby="album-title"
        closedby="any"
      >
        <div>
          <div className="album-head">
            <h2 id="album-title">Stamp album</h2>
            <Button
              variant="quiet"
              size="icon"
              aria-label="Close album"
              onClick={() => album.current?.close()}
            >
              <Icon name="x" />
            </Button>
          </div>
          <p>
            {complete
              ? "All six found. You have read this page more closely than most people read their mail."
              : "Six stamps are hidden around this page. Your album is kept in this browser."}
          </p>
          <ul>
            {stamps.map(([id, title, icon, hint]) => {
              const has = found.includes(id);
              return (
                <li key={id}>
                  {has ? (
                    <div className="stamp" {...tilt}>
                      <Icon name={icon} size={32} />
                      <span>Mailonym</span>
                    </div>
                  ) : (
                    <div className="stamp-gap" />
                  )}
                  <strong>{title}</strong>
                  <p>{has ? "Found" : hint}</p>
                </li>
              );
            })}
          </ul>
          {found.length > 0 && (
            <button type="button" className="text-link" onClick={reset}>
              Empty the album
            </button>
          )}
          {complete && (
            <div
              className="paid-mark"
              aria-hidden="true"
              ref={(mark) => {
                if (mark) return thunk(mark);
              }}
            >
              Postmaster
            </div>
          )}
        </div>
      </dialog>
    </>
  );
}

// A paper plane crosses the page when someone types the word.
export function Airmail({
  flight,
  onTyped,
}: {
  flight: number;
  onTyped: () => void;
}) {
  const plane = useRef<SVGSVGElement>(null);
  const allowed = useMotionAllowed();

  useEffect(() => {
    let typed = "";
    function listen(event: globalThis.KeyboardEvent) {
      // Form fields keep their text to themselves.
      if (event.target instanceof HTMLInputElement) return;
      if (event.key.length !== 1) return;
      typed = (typed + event.key.toLowerCase()).slice(-7);
      if (typed === "airmail") onTyped();
    }
    document.addEventListener("keydown", listen);
    return () => document.removeEventListener("keydown", listen);
  }, [onTyped]);

  useEffect(() => {
    if (!flight || !allowed || !plane.current) return;
    const animation = animate(
      plane.current,
      {
        transform: [
          "translate(-200px, 78vh) rotate(-8deg)",
          "translate(35vw, 40vh) rotate(-16deg)",
          "translate(60vw, 46vh) rotate(6deg)",
          "translate(115vw, 4vh) rotate(-20deg)",
        ],
      },
      { duration: 2.6, ease: "easeInOut" },
    );
    return () => animation.cancel();
  }, [flight, allowed]);

  if (!allowed) return null;
  return (
    <svg
      ref={plane}
      className="airmail"
      viewBox="0 0 120 70"
      aria-hidden="true"
    >
      <path d="M4 34 116 4 62 62 46 42Z" />
      <path d="M116 4 46 42l2 24 14-16" />
      <path d="M116 4 30 38M116 4 54 52M116 4 58 57" strokeWidth=".6" />
    </svg>
  );
}
