"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

const STORAGE_KEY = "sitelen-theme";
const listeners = new Set<() => void>();

function getSnapshot(): boolean {
  return document.documentElement.getAttribute("data-theme") === "light";
}

// Matches the server's unconditional dark render; the real value is read
// right after hydration via getSnapshot, which useSyncExternalStore handles
// without a hydration-mismatch warning.
function getServerSnapshot(): boolean {
  return false;
}

function subscribe(callback: () => void): () => void {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

function setTheme(light: boolean): void {
  if (light) {
    document.documentElement.setAttribute("data-theme", "light");
  } else {
    document.documentElement.removeAttribute("data-theme");
  }
  try {
    localStorage.setItem(STORAGE_KEY, light ? "light" : "dark");
  } catch {
    // ignore: private browsing / blocked storage
  }
  listeners.forEach((listener) => listener());
}

export default function ThemeToggle() {
  const isLight = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  return (
    <button
      type="button"
      onClick={() => setTheme(!isLight)}
      aria-label={isLight ? "다크 모드로 전환" : "라이트 모드로 전환"}
      className="btn-ghost flex size-9 items-center justify-center rounded-lg"
    >
      {isLight ? <Moon className="size-4" aria-hidden="true" /> : <Sun className="size-4" aria-hidden="true" />}
    </button>
  );
}
