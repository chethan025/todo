// Light or dark theme. By default the app follows the device's setting
// (prefers-color-scheme) and switches with it; picking Light or Dark (the
// header button or the profile page) is remembered in localStorage.
// index.html applies the theme before the app loads, so the page doesn't
// flash.
import { BAR_COLORS, currentLook } from "./look";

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

function apply(theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", BAR_COLORS[currentLook()][theme]);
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
