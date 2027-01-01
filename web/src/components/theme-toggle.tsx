import { useEffect, useState } from "react";
import { Button } from "./ui/button";

const key = "mailonym-theme";

export function ThemeToggle({
  onChange,
}: {
  onChange?: (theme: "light" | "dark") => void;
}) {
  const [dark, setDark] = useState(
    () => document.documentElement.dataset.theme === "dark",
  );

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const update = () => {
      if (!localStorage.getItem(key)) {
        document.documentElement.dataset.theme = media.matches
          ? "dark"
          : "light";
        document.documentElement.style.colorScheme = media.matches
          ? "dark"
          : "light";
        setDark(media.matches);
      }
    };
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  function toggle() {
    const next = dark ? "light" : "dark";
    onChange?.(next);
    const apply = () => {
      document.documentElement.dataset.theme = next;
      document.documentElement.style.colorScheme = next;
      try {
        localStorage.setItem(key, next);
      } catch {
        /* Private browsing can disable storage. */
      }
      setDark(next === "dark");
    };
    if (
      !document.startViewTransition ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      apply();
      return;
    }
    const transition = document.startViewTransition(apply);
    transition.ready
      .then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              "polygon(0 0, 100% 0, 100% 0, 50% 0, 0 0)",
              "polygon(0 0, 100% 0, 100% 18%, 50% 62%, 0 18%)",
              "polygon(0 0, 100% 0, 100% 100%, 50% 144%, 0 100%)",
            ],
          },
          {
            duration: 650,
            easing: "cubic-bezier(.65, 0, .35, 1)",
            pseudoElement: "::view-transition-new(root)",
          },
        );
      })
      .catch(() => {});
  }

  return (
    <Button
      variant="quiet"
      size="icon"
      className="theme-toggle"
      onClick={toggle}
      aria-label={`Switch to ${dark ? "light" : "dark"} mode`}
      title={`Switch to ${dark ? "light" : "dark"} mode`}
    >
      <svg
        className="theme-symbol"
        aria-hidden="true"
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {dark ? (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
          </>
        ) : (
          <path d="M20.5 13A8.5 8.5 0 0 1 11 3.5 8.5 8.5 0 1 0 20.5 13Z" />
        )}
      </svg>
    </Button>
  );
}
