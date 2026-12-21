// Your accent colour: one per look, picked under Settings → Appearance.
// Each look has its own colour (cobalt in Focus, amber in Stone…) and a few
// suggestions that suit it; you can also pick any colour.
//
// From the one colour you pick, a light and a dark version are worked out
// so text in the accent stays readable (at least 4.5:1) on either theme,
// plus the colour of text and ticks drawn on top of it. They're applied as
// CSS variables over the look's own, on <html data-accent>.
//
// The picks are remembered in this browser (localStorage) and, once the
// profiles table has an `accents` column, on your profile too.
import { useEffect, useSyncExternalStore } from "react";
import { currentLook } from "./look";

// The look's own colour first (value null), then suggestions.
export const ACCENTS = {
  planner: [
    { value: null, label: "Ink green", hex: "#1d6b53" },
    { value: "#0f766e", label: "Teal" },
    { value: "#1f63a8", label: "Ocean" },
    { value: "#7c3a8c", label: "Plum" },
    { value: "#b4532a", label: "Rust" },
    { value: "#4a5568", label: "Slate" },
  ],
  focus: [
    { value: null, label: "Cobalt", hex: "#3157e0" },
    { value: "#6d4fd8", label: "Violet" },
    { value: "#0d8a7d", label: "Teal" },
    { value: "#c93e66", label: "Rose" },
    { value: "#d0611b", label: "Orange" },
    { value: "#2f8a4e", label: "Green" },
  ],
  stone: [
    { value: null, label: "Amber", hex: "#c27712" },
    { value: "#b4532f", label: "Terracotta" },
    { value: "#6b7a2a", label: "Olive" },
    { value: "#4f7d5c", label: "Sage" },
    { value: "#b04a62", label: "Clay rose" },
    { value: "#4b58a8", label: "Dusk blue" },
  ],
  classic: [
    { value: null, label: "Indigo", hex: "#5b5bd6" },
    { value: "#2563eb", label: "Blue" },
    { value: "#0f8b8d", label: "Teal" },
    { value: "#c7368f", label: "Pink" },
    { value: "#dc5f1c", label: "Orange" },
    { value: "#2f9e5b", label: "Green" },
  ],
};

// Looks whose primary buttons are filled with the accent.
const FILLS_BUTTONS = new Set(["planner", "classic"]);

const KEY = "accents";
export const isHex = (v) => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);

/* ---------- Colour maths ---------- */

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const toHex = (c) => `#${c.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("")}`;
const mix = (hex, other, amount) => {
  const a = rgb(hex), b = rgb(other);
  return toHex(a.map((v, i) => v + (b[i] - v) * amount));
};
const luminance = (hex) => {
  const [r, g, b] = rgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a, b) => {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
const rgba = (hex, alpha) => `rgba(${rgb(hex).join(", ")}, ${alpha})`;
// Black or white, whichever reads better on the colour.
const inkOn = (hex) => (contrast(hex, "#ffffff") >= contrast(hex, "#111214") ? "#ffffff" : "#111214");

// Step the colour towards `to` until it reaches the contrast wanted
// against `ground`.
function until(hex, to, ground, wanted) {
  let c = hex;
  for (let i = 0; i < 40 && contrast(c, ground) < wanted; i++) c = mix(c, to, 0.06);
  return c;
}

// The CSS variables for one colour, on light and on dark.
export function shades(hex) {
  const light = until(hex, "#000000", "#ffffff", 4.6);
  const dark = until(hex, "#ffffff", "#151618", 5.2);
  return {
    light: { accent: light, hover: mix(light, "#000000", 0.12), strong: mix(light, "#000000", 0.25), soft: rgba(light, 0.1), ink: inkOn(light) },
    dark: { accent: dark, hover: mix(dark, "#ffffff", 0.12), strong: mix(dark, "#ffffff", 0.3), soft: rgba(dark, 0.15), ink: inkOn(dark) },
  };
}

function css(hex, look) {
  const s = shades(hex);
  const vars = (v) => [
    `--accent: ${v.accent};`, `--accent-hover: ${v.hover};`, `--accent-strong: ${v.strong};`,
    `--accent-soft: ${v.soft};`, `--accent-ink: ${v.ink};`, `--focus: ${v.accent};`, `--brand-hash: ${v.accent};`,
    FILLS_BUTTONS.has(look) ? `--primary-text: ${v.ink};` : "",
  ].join(" ");
  return [
    `:root[data-accent] { ${vars(s.dark)} }`,
    `:root[data-accent][data-theme="light"] { ${vars(s.light)} }`,
    // Things drawn on top of the accent take its ink colour.
    ":root[data-accent] .skip-link, :root[data-accent] .fab, :root[data-accent][data-look=\"focus\"] .check .icon { color: var(--accent-ink); }",
  ].join("\n");
}

/* ---------- The picks ---------- */

function saved() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "{}");
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}

let picks = typeof window === "undefined" ? {} : saved();
const listeners = new Set();

// Puts the current look's accent on the page (or takes it off).
export function applyAccent(look = currentLook()) {
  const hex = picks[look];
  const root = document.documentElement;
  let el = document.getElementById("accent-css");
  if (!isHex(hex)) {
    delete root.dataset.accent;
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement("style");
    el.id = "accent-css";
    document.head.appendChild(el);
  }
  el.textContent = css(hex, look);
  root.dataset.accent = "";
}

// hex: a colour, or null for the look's own.
export function setAccent(look, hex) {
  const next = { ...picks };
  if (isHex(hex)) next[look] = hex.toLowerCase();
  else delete next[look];
  picks = next;
  try { localStorage.setItem(KEY, JSON.stringify(picks)); } catch { /* private mode */ }
  if (look === currentLook()) applyAccent(look);
  listeners.forEach((fn) => fn());
  return picks;
}

const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

// All picks ({ look: "#hex" }), re-rendering when one changes.
export const useAccents = () => useSyncExternalStore(subscribe, () => picks, () => picks);

// After sign-in: use the picks saved on the profile, if there are any.
export function useProfileAccents(saved) {
  useEffect(() => {
    if (!saved || typeof saved !== "object") return;
    const clean = Object.fromEntries(Object.entries(saved).filter(([, v]) => isHex(v)));
    if (JSON.stringify(clean) === JSON.stringify(picks)) return;
    picks = clean;
    try { localStorage.setItem(KEY, JSON.stringify(picks)); } catch { /* private mode */ }
    applyAccent();
    listeners.forEach((fn) => fn());
  }, [saved]);
}
