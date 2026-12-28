// Your theme colour: one per look, picked under Settings → Appearance.
// Each look has its own colour (cobalt in Focus, amber in Stone…) and a few
// suggestions that suit it; you can also pick any colour.
//
// A pick re-tints the whole look, not just its accent: every colour of the
// look's own hue (Planner's green cover and desk, Stone's warm greys,
// Classic's indigo-grey) is turned to the picked hue, keeping its
// lightness so contrast stays as designed; backgrounds and greys take a
// light tint of it. Colours with a meaning of their own (status dots, red
// for overdue, the star, tags, green for done) are left alone. On top of
// that, the accent itself gets a light and a dark version worked out so
// text in it stays readable (at least 4.5:1) on either theme.
//
// The picks are remembered in this browser (localStorage) and on your
// profile (profiles.accents).
import { useEffect, useSyncExternalStore } from "react";
import { accentOf, currentLook } from "./look";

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
  glass: [
    { value: null, label: "Blue", hex: "#0066d6" },
    { value: "#8e44d9", label: "Purple" },
    { value: "#d6336c", label: "Pink" },
    { value: "#e07000", label: "Orange" },
    { value: "#2e9c48", label: "Green" },
    { value: "#6e6e78", label: "Graphite" },
  ],
  relief: [
    { value: null, label: "Petrol", hex: "#0a6577" },
    { value: "#a3266d", label: "Magenta" },
    { value: "#6a46c9", label: "Violet" },
    { value: "#a8501c", label: "Copper" },
    { value: "#4d6b1f", label: "Moss" },
    { value: "#4c5561", label: "Graphite" },
  ],
  clay: [
    { value: null, label: "Blueberry", hex: "#3d4fb8" },
    { value: "#b0245c", label: "Raspberry" },
    { value: "#7a3fa0", label: "Plum" },
    { value: "#1f6b57", label: "Pine" },
    { value: "#8a4a22", label: "Cocoa" },
    { value: "#4d4658", label: "Ink" },
  ],
  brim: [
    { value: null, label: "Lime", hex: "#cbe84c" },
    { value: "#ffb38a", label: "Apricot" },
    { value: "#ff9dbb", label: "Rose" },
    { value: "#c3a6ff", label: "Lilac" },
    { value: "#86cdf5", label: "Sky" },
    { value: "#6fdcc0", label: "Mint" },
  ],
  "cozy-scarf": [
    { value: null, label: "Mulberry", hex: "#a12f57" },
    { value: "#2f6b4f", label: "Pine" },
    { value: "#2f5d92", label: "Fjord" },
    { value: "#6a4a9c", label: "Heather" },
    { value: "#a4551c", label: "Cinnamon" },
    { value: "#5c6470", label: "Grey wool" },
  ],
  "cozy-cabin": [
    { value: null, label: "Ember", hex: "#9d3e00" },
    { value: "#2f6b4f", label: "Pine" },
    { value: "#8c2f39", label: "Cranberry" },
    { value: "#2f5d92", label: "Denim" },
    { value: "#7a6a1c", label: "Moss" },
    { value: "#5c6470", label: "Stone" },
  ],
  "cozy-tea": [
    { value: null, label: "Rain", hex: "#0c6d72" },
    { value: "#4d7a35", label: "Matcha" },
    { value: "#a4551c", label: "Rooibos" },
    { value: "#a13d6a", label: "Hibiscus" },
    { value: "#4a5fa8", label: "Earl Grey" },
    { value: "#6b5a4c", label: "Oolong" },
  ],
  "cozy-lantern": [
    { value: null, label: "Heather", hex: "#6e48a4" },
    { value: "#1f7a63", label: "Aurora" },
    { value: "#2f5fae", label: "Polar blue" },
    { value: "#b03a6b", label: "Fireweed" },
    { value: "#a4551c", label: "Campfire" },
    { value: "#5a6072", label: "Slate" },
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
const FILLS_BUTTONS = new Set(["planner", "classic", "relief", "clay", ...Object.keys(ACCENTS).filter((k) => k.startsWith("cozy-"))]);

// The surface the accent must stay readable on, as [light, dark].
const GROUNDS = { relief: ["#e3e8ed", "#262b31"], clay: ["#f3dcd2", "#4a3a52"], brim: ["#cbe84c", "#2b5230"] };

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
export function shades(hex, [onLight, onDark] = ["#ffffff", "#151618"]) {
  const light = until(hex, "#000000", onLight, 4.6);
  const dark = until(hex, "#ffffff", onDark, 5.2);
  return {
    light: { accent: light, hover: mix(light, "#000000", 0.12), strong: mix(light, "#000000", 0.25), soft: rgba(light, 0.1), ink: inkOn(light) },
    dark: { accent: dark, hover: mix(dark, "#ffffff", 0.12), strong: mix(dark, "#ffffff", 0.3), soft: rgba(dark, 0.15), ink: inkOn(dark) },
  };
}

function css(hex, look) {
  const s = shades(hex, GROUNDS[look]);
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

/* ---------- Re-tinting a look's stylesheet ---------- */

// sRGB ⇄ OKLCH (L 0–1, C, H degrees).
const lin = (v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
const unlin = (v) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
function toOklch([r8, g8, b8]) {
  const [r, g, b] = [lin(r8), lin(g8), lin(b8)];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [L, Math.hypot(A, B), ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360];
}
function fromOklchLinear(L, C, H) {
  const A = C * Math.cos((H * Math.PI) / 180), B = C * Math.sin((H * Math.PI) / 180);
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}
// Lowers the chroma until the colour fits in sRGB.
function fromOklch(L, C, H) {
  let lo = 0, hi = C;
  const fits = (c) => fromOklchLinear(L, c, H).every((v) => v >= -0.0005 && v <= 1.0005);
  if (!fits(hi)) {
    for (let i = 0; i < 18; i++) { const mid = (lo + hi) / 2; if (fits(mid)) lo = mid; else hi = mid; }
    hi = lo;
  }
  return fromOklchLinear(L, hi, H).map((v) => Math.min(255, Math.max(0, unlin(Math.min(1, Math.max(0, v))))));
}
const angle = (a, b) => Math.abs(((a - b + 540) % 360) - 180);

// Properties whose colours mean something and keep them (and Glass's
// picture, which wallCss colours, Clay's page colours, Cozy's cold outdoors, and the calendar's kinds).
const KEEP = /^--(success|danger|star|tag|st|overlay|raw-focus|wall|clay|cal|frost)\b|shadow/;
const COLOR = /#([0-9a-f]{6}|[0-9a-f]{3})\b|rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)/gi;

// A function that re-tints one colour from the look's hue to the pick's.
function tinter(look, hex) {
  const [, baseC, baseH] = toOklch(rgb(ACCENTS[look][0].hex));
  const [, pickC, pickH] = toOklch(rgb(hex));
  const greyPick = pickC < 0.02; // a grey pick: no tint at all
  // A grey has no hue to speak of (the maths says yellow), so it must not be
  // strengthened: it came out olive.
  const ratio = greyPick ? pickC / baseC : Math.min(2.5, Math.max(0.15, pickC / baseC));
  return ([r, g, b]) => {
    const [L, C, H] = toOklch([r, g, b]);
    if (C < 0.002 && (L > 0.985 || L < 0.02)) return null; // pure white / black stay
    if (C < 0.04) {
      // Greys and backgrounds: a light tint of the pick.
      const c = greyPick ? Math.min(C * 0.3, pickC) : Math.min(0.03, Math.max(C, L > 0.9 ? 0.006 : 0.01));
      return fromOklch(L, c, pickH);
    }
    if (angle(H, baseH) > 45) return null; // another colour with its own job
    return fromOklch(L, C * ratio, pickH);
  };
}

const memo = new Map();
// The look's stylesheet with every colour of its own hue re-tinted.
export function tintCss(css, look, hex) {
  const key = `${look}|${hex}|${css.length}`;
  if (memo.has(key)) return memo.get(key);
  const tint = tinter(look, hex);
  const out = css.replace(/([\w-]+)(\s*:\s*)([^;{}]+)/g, (all, prop, sep, value) => {
    if (KEEP.test(prop) || value.includes("base64")) return all;
    return prop + sep + value.replace(COLOR, (m, h, r, g, b, a) => {
      const c = h ? rgb(`#${h.length === 3 ? [...h].map((x) => x + x).join("") : h}`) : [+r, +g, +b];
      const t = tint(c);
      if (!t) return m;
      return h ? toHex(t) : `rgba(${t.map(Math.round).join(", ")}, ${a ?? 1})`;
    });
  });
  memo.clear();
  memo.set(key, out);
  return out;
}

// One colour (e.g. the browser bar's) re-tinted the same way.
export function tintColor(color, look) {
  const hex = picks[look];
  if (!isHex(hex)) return color;
  const t = tinter(look, hex)(rgb(color));
  return t ? toHex(t) : color;
}

/* ---------- Glass's picture ---------- */

// Colours for the hills picture: the sky, the middle and the glow on the
// horizon. The hills take all three. With none picked it follows the accent.
export const WALLS = [
  { label: "Dusk", colors: ["#3a4fc4", "#8a4fc0", "#d0568f"] },
  { label: "Sunset", colors: ["#6a3fb5", "#d8456b", "#f08a3c"] },
  { label: "Aurora", colors: ["#3b3fa8", "#0f9a92", "#5fc45a"] },
  { label: "Lagoon", colors: ["#1f5fc0", "#1398b8", "#3cc7a0"] },
  { label: "Candy", colors: ["#7a5be0", "#e05cb0", "#4aa8e8"] },
  { label: "Meadow", colors: ["#1f8a8a", "#4c9a3a", "#d0b030"] },
  { label: "Ember", colors: ["#8a2f5a", "#c8402f", "#e0a030"] },
];
const WALL_KEYS = ["glass-1", "glass-2", "glass-3"];

// The picked colours ([sky, middle, glow]), or null to follow the accent.
export const wallPick = (all) => (WALL_KEYS.every((k) => isHex(all[k])) ? WALL_KEYS.map((k) => all[k]) : null);

// The accent spread into three neighbouring colours.
export function spread(hex) {
  const [L, C, H] = toOklch(rgb(hex));
  return [-40, 0, 40].map((turn) => toHex(fromOklch(L, C, (H + turn + 360) % 360)));
}

// Each part of the picture: which colour it takes, and its lightness on dark
// and on light. Only hue and strength come from the pick; the lightness is
// fixed so text straight on the picture stays readable in any colour.
const WALL_PARTS = [
  ["top", 0, 0.2, 0.88], ["sky", 0, 0.29, 0.91], ["low", 1, 0.34, 0.92], ["glow", 2, 0.38, 0.93],
  ["hill-1", 1, 0.33, 0.9], ["hill-2", 2, 0.27, 0.88], ["hill-3", 0, 0.21, 0.86],
];
export function wallCss(colors) {
  const lch = colors.map((c) => toOklch(rgb(c)));
  const vars = (light) => WALL_PARTS.map(([part, i, onDark, onLight]) => {
    const [, C, H] = lch[i];
    const L = light ? onLight : onDark;
    return `--wall-${part}: ${toHex(fromOklch(L, Math.min(C * 0.7, light ? 0.075 : 0.115), H))};`;
  }).join(" ");
  // On dark, the see-through panels take a hint of the sky: a plain grey
  // looks muddy over warm hills.
  const [, skyC, skyH] = lch[0];
  const panel = (L) => toHex(fromOklch(L, Math.min(skyC, 0.04), skyH));
  return `:root:root { ${vars(false)} --group: ${panel(0.24)}; --surface: ${panel(0.29)}; }\n:root:root[data-theme="light"] { ${vars(true)} --group: #ffffff; --surface: #ffffff; }`;
}

// The top of the sky as [dark, light], or null while it is the stylesheet's.
export const skyColors = () => {
  const found = document.getElementById("wall-css")?.textContent.match(/(?<=--wall-top: )#\w{6}/g);
  return found?.length === 2 ? found : null;
};

// Puts the picture's colours on the page. None picked and no accent: the
// stylesheet's own.
function applyWall(look) {
  document.getElementById("wall-css")?.remove();
  const colors = look !== "glass" ? null : wallPick(picks) ?? (isHex(picks.glass) ? spread(picks.glass) : null);
  if (!colors) return;
  const el = document.createElement("style");
  el.id = "wall-css";
  el.textContent = wallCss(colors);
  document.head.appendChild(el);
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

// The look's stylesheet as loaded (look.js hands it over), so a new pick
// can re-tint it without loading it again.
const sheets = {};

// Puts the look's stylesheet on the page, re-tinted to your colour if you
// picked one, and the accent on top of it.
export function paintLook(look, css) {
  if (css != null) sheets[look] = css;
  if (sheets[look] == null) return;
  let sheet = document.getElementById("look-css");
  if (!sheet) {
    sheet = document.createElement("style");
    sheet.id = "look-css";
    document.head.appendChild(sheet);
  }
  const hex = picks[look];
  sheet.textContent = isHex(hex) ? tintCss(sheets[look], look, hex) : sheets[look];
  applyAccent(look);
  applyWall(look);
}

// Puts the current look's accent on the page (or takes it off).
function applyAccent(look = accentOf(currentLook())) {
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

let frame = 0;
function repaint() {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(() => {
    const look = accentOf(currentLook());
    paintLook(look);
    window.dispatchEvent(new CustomEvent("app:accent", { detail: look }));
  });
}

// hex: a colour, or null for the look's own.
export function setAccent(look, hex) {
  const next = { ...picks };
  if (isHex(hex)) next[look] = hex.toLowerCase();
  else delete next[look];
  picks = next;
  try { localStorage.setItem(KEY, JSON.stringify(picks)); } catch { /* private mode */ }
  if (look === accentOf(currentLook())) repaint();
  listeners.forEach((fn) => fn());
  return picks;
}

// colors: [sky, middle, glow], or null to follow the accent. Kept with the
// accents, so they are saved on your profile too.
export function setWall(colors) {
  const next = { ...picks };
  WALL_KEYS.forEach((k, i) => {
    if (colors) next[k] = colors[i].toLowerCase();
    else delete next[k];
  });
  picks = next;
  try { localStorage.setItem(KEY, JSON.stringify(picks)); } catch { /* private mode */ }
  if (currentLook() === "glass") repaint();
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
    repaint();
    listeners.forEach((fn) => fn());
  }, [saved]);
}
