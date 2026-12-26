// Event types (the event_types table): what a kind of event looks like, and
// what moves on its card. The app's own types have no user_id and can't be
// changed; copying one makes your own.
import { useSyncExternalStore } from "react";
import { PROJECT_COLORS, projectColor } from "./projectStyle";
import { eventStart, eventStatus, localMoment } from "./events";

export const TYPE_COLORS = PROJECT_COLORS;
export const TYPE_ICONS = ["calendar", "cake", "gift", "heart", "ring", "sparkle", "snowflake", "plane", "music", "flag", "users", "trophy", "graduation", "camera", "home", "briefcase", "book", "star", "sun", "bell", "bolt", "tree", "flute", "dollar", "dunes", "pumpkin", "planet"];

export const ANIMATIONS = [
  { value: "none", label: "None" },
  { value: "balloons", label: "Balloons" },
  { value: "confetti", label: "Confetti" },
  { value: "hearts", label: "Hearts" },
  { value: "petals", label: "Petals" },
  { value: "fireworks", label: "Fireworks" },
  { value: "snow", label: "Snow" },
  { value: "planes", label: "Planes" },
  { value: "notes", label: "Music notes" },
  { value: "stars", label: "Stars" },
  { value: "lightning", label: "Lightning" },
  { value: "christmas", label: "Christmas snow" },
  { value: "newyear", label: "New Year party" },
  { value: "cash", label: "Coins and cash" },
  { value: "sandworm", label: "Sandworm" },
  { value: "haunted", label: "Haunted night" },
  { value: "battleworld", label: "Battleworld" },
  { value: "glow", label: "Glow" },
];
export const AMOUNTS = [{ value: "calm", label: "Calm" }, { value: "normal", label: "Normal" }, { value: "lively", label: "Lively" }];
export const PLAYS = [{ value: "always", label: "Always" }, { value: "day", label: "Only once it's here" }];
// The scenes bring their own surfaces, the same in every look.
export const CARDS = [
  { value: "plain", label: "Plain" },
  { value: "tint", label: "Tinted" },
  { value: "outline", label: "Outlined" },
  { value: "dark", label: "Dark magic", scene: true },
  { value: "snowy", label: "Snowy white", scene: true },
  { value: "party", label: "Party night", scene: true },
  { value: "cash", label: "Gold and cash", scene: true },
  { value: "desert", label: "Desert sun", scene: true },
  { value: "haunted", label: "Haunted dusk", scene: true },
  { value: "comic", label: "Comic book", scene: true },
];

export const NEW_TYPE = { name: "", color: "indigo", icon: "calendar", animation: "confetti", amount: "normal", plays: "always", card: "tint" };
export const typeFields = ({ name, color, icon, animation, amount, plays, card }) => ({ name, color, icon, animation, amount, plays, card });

const known = (list, value, other) => (list.some((x) => x.value === value) ? value : other);
export const typeColor = (type) => projectColor(type);
export const typeIcon = (type) => (TYPE_ICONS.includes(type?.icon) ? type.icon : "calendar");
export const animationLabel = (type) => ANIMATIONS.find((a) => a.value === type.animation)?.label ?? "None";

// The class of a card that brings its own surfaces, or nothing.
export const sceneClass = (type) => (CARDS.some((c) => c.scene && c.value === type?.card) ? `card-scene card-${type.card}` : "");

// The class and colour a card, dialog or preview gets from its type.
export const typeLook = (type) => (type
  ? { className: `has-type ${sceneClass(type) || `card-${known(CARDS, type.card, "plain")}`}`, style: { "--et": typeColor(type) } }
  : { className: "", style: undefined });

// What moves on an event's card now, or null. Nothing on past events.
export function eventAnimation(event, now) {
  const type = event.type;
  const animation = type && known(ANIMATIONS, type.animation, "none");
  if (!animation || animation === "none" || eventStatus(event, now) === "past") return null;
  // "Once it's here": from the start of its first day.
  if (type.plays === "day" && now < localMoment(event.event_date) && now < eventStart(event)) return null;
  return { animation, amount: known(AMOUNTS, type.amount, "normal") };
}

/* ---------- Animations on or off, in this browser ---------- */
const KEY = "event-motion";
const listeners = new Set();
let on = true;
try { on = localStorage.getItem(KEY) !== "off"; } catch { /* private mode */ }

export function setEventMotion(next) {
  on = next;
  try { localStorage.setItem(KEY, next ? "on" : "off"); } catch { /* private mode */ }
  listeners.forEach((fn) => fn());
}
export const useEventMotion = () => useSyncExternalStore(
  (fn) => { listeners.add(fn); return () => listeners.delete(fn); }, () => on, () => true);
