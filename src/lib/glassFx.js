import { useSyncExternalStore } from "react";
import { PICTURES } from "../ui/glass/wall";
import { repaintKit } from "./look";

// Glass only: the glass effect settings, from the dialog behind "Picture and
// glass" in Settings. One group for the window glass (sidebar, toolbar, page,
// widgets) and one for cards and sections, each with opacity (0 to 100,
// 50 is the designed amount), blur (px) and brightness (50 to 150%), plus
// the background picture (ui/glass/wall.js) and how soft it is (0 to 100).
// Kept in this browser as JSON ("glass-fx") and as the
// CSS rule they make ("glass-css"), which index.html puts in place before
// the first draw.
export const GLASS_DEFAULTS = {
  win: { opacity: 50, blur: 28, bright: 100 },
  card: { opacity: 50, blur: 6, bright: 100 },
  wall: "hills",
  soft: 0,
};
const FX_KEY = "glass-fx";
const CSS_KEY = "glass-css";
const clamp = (n, lo, hi, d) => (Number.isFinite(+n) ? Math.min(hi, Math.max(lo, Math.round(+n))) : d);
const cleanGroup = (g = {}, d) => ({
  opacity: clamp(g.opacity, 0, 100, d.opacity),
  blur: clamp(g.blur, 0, 64, d.blur),
  bright: clamp(g.bright, 50, 150, d.bright),
});
const clean = (fx = {}) => ({
  win: cleanGroup(fx.win, GLASS_DEFAULTS.win),
  card: cleanGroup(fx.card, GLASS_DEFAULTS.card),
  wall: PICTURES.some((p) => p.value === fx.wall) ? fx.wall : GLASS_DEFAULTS.wall,
  soft: clamp(fx.soft, 0, 100, 0),
});
function readGlass() {
  if (typeof window === "undefined") return GLASS_DEFAULTS;
  try {
    const saved = localStorage.getItem(FX_KEY);
    if (saved) return clean(JSON.parse(saved));
    // The earlier Clear/Tinted, Soft/Medium/Strong and Dusk/Plain choices.
    const blur = { soft: 12, strong: 48 }[localStorage.getItem("glass-blur")];
    return clean({
      win: { opacity: localStorage.getItem("glass") === "tinted" ? 85 : 50, blur: blur ?? 28 },
      wall: localStorage.getItem("glass-wall"),
    });
  } catch { return GLASS_DEFAULTS; }
}
// Opacity: below 50 scales the designed amount toward clear, above 50 takes
// it toward solid. Brightness: brightens what shows through, and lifts the
// fill toward white (or black) by up to 25%, so text keeps its contrast.
const split = (o) => [Math.min(o, 50) / 50, Math.max(o - 50, 0) / 50];
const lift = (b) => [b >= 100 ? "white" : "black", `${Math.min(Math.abs(b - 100) / 2, 25)}%`];
export function glassCss({ win, card }) {
  const [lo, hi] = split(win.opacity);
  const [clo, chi] = split(card.opacity);
  const [l, la] = lift(win.bright);
  const [cl, cla] = lift(card.bright);
  // Blur alone goes on a layer inside the card (see .card::before in
  // glass.css); with a brightness both have to be on the card itself.
  const plain = card.bright === 100;
  const cardFilter = plain ? "none" : `blur(${card.blur}px) brightness(${card.bright}%)`;
  const cardBlur = plain && card.blur > 0 ? `blur(${card.blur}px)` : "none";
  return `:root:root:root{--o-lo:${lo};--o-hi:${hi};--blur:${win.blur}px;--blur-main:${Math.round((win.blur * 10) / 7)}px;` +
    `--bright:${win.bright}%;--lift:${l};--lift-a:${la};--c-lo:${clo};--c-hi:${chi};--card-filter:${cardFilter};--card-blur:${cardBlur};` +
    `--card-lift:${cl};--card-lift-a:${cla}}`;
}
let glass = readGlass();
function paintGlass() {
  if (typeof document === "undefined") return;
  let el = document.getElementById("glass-fx");
  if (!el) { el = document.createElement("style"); el.id = "glass-fx"; document.head.appendChild(el); }
  el.textContent = glassCss(glass);
}
paintGlass();
const glassListeners = new Set();
// setGlass({ win: { blur: 40 } }) changes just that; setGlass(GLASS_DEFAULTS)
// puts everything back.
export function setGlass(change) {
  glass = clean({
    win: { ...glass.win, ...change.win },
    card: { ...glass.card, ...change.card },
    wall: change.wall ?? glass.wall,
    soft: change.soft ?? glass.soft,
  });
  try {
    localStorage.setItem(FX_KEY, JSON.stringify(glass));
    localStorage.setItem(CSS_KEY, glassCss(glass));
    ["glass", "glass-blur", "glass-wall"].forEach((k) => localStorage.removeItem(k));
  } catch { /* private mode */ }
  paintGlass();
  repaintKit();
  glassListeners.forEach((fn) => fn());
}
export const useGlass = () => useSyncExternalStore(
  (fn) => { glassListeners.add(fn); return () => glassListeners.delete(fn); },
  () => glass, () => GLASS_DEFAULTS);
