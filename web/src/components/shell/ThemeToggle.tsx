"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";
import { IconButton } from "@/components/ui";

type Mode = "light" | "dark";

// The mode lives on <html data-theme>: the root layout's script sets it before the first paint.
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

function getMode(): Mode {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

/** Switches the dashboard between light and dark, and remembers the choice. */
export function ThemeToggle() {
  const mode = useSyncExternalStore(subscribe, getMode, () => "light" as Mode);
  const next: Mode = mode === "dark" ? "light" : "dark";

  return (
    <IconButton
      type="button"
      onClick={() => {
        document.documentElement.dataset.theme = next;
        localStorage.setItem("staffly-theme", next);
      }}
      aria-label={`Switch to ${next} mode`}
    >
      {mode === "dark" ? <Sun /> : <Moon />}
    </IconButton>
  );
}
