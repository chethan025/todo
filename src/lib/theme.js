// Light or dark theme. By default the app follows the device's setting
// (prefers-color-scheme) and switches with it; picking Light or Dark (the
// header button or the profile page) is remembered in localStorage.
// index.html applies the theme before the app loads, so the page doesn't
// flash.
import { useSyncExternalStore } from "react";
import { paintBar } from "./look";

const KEY = "theme";
const media = typeof window !== "undefined" && window.matchMedia
  ? window.matchMedia("(prefers-color-scheme: light)")
  : null;

const systemTheme = () => (media?.matches ? "light" : "dark");

// "light", "dark" or "system".
export function themePreference() {
  try {
    const saved = localStorage.getItem(KEY);
    return saved === "light" || saved === "dark" ? saved : "system";
  } catch {
    return "system";
  }
}

export function currentTheme() {
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

// The current theme, re-rendering when it changes.
const onTheme = (fn) => {
  window.addEventListener("app:theme", fn);
  return () => window.removeEventListener("app:theme", fn);
};
export const useTheme = () => useSyncExternalStore(onTheme, currentTheme);

function apply(theme) {
  document.documentElement.dataset.theme = theme;
  paintBar(); // the look's bar colour, in your theme colour if you picked one
  window.dispatchEvent(new Event("app:theme"));
}

// pref: "light", "dark" or "system".
export function setTheme(pref) {
  try {
    if (pref === "system") localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, pref);
  } catch { /* private mode */ }
  apply(pref === "system" ? systemTheme() : pref);
}

// Follow the device when no theme was picked.
media?.addEventListener?.("change", () => {
  if (themePreference() === "system") apply(systemTheme());
});
