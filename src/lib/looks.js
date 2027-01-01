// Everything a look is, one record each. Adding a look is adding a record
// here, its stylesheet and its Today (ui/<theme>/Today.jsx, listed in
// pages/Dashboard.jsx); tests/unit/looks.test.js says what's missing.
// index.html's copy of the start-up colours is made from this too
// (vite.config.js), and so is the list of landing page pictures.
//
// Plain data, so scripts and the build can read it. Which look is on, and
// putting it on the page, is in look.js.
//
// - kinds: variants that share its stylesheet, each its own look ("cozy-tea").
//   They can have kinds too. A kind has everything its theme has, unless it
//   says otherwise. kindsLabel: what Settings calls them ("Kind").
// - nav: where the pages are on a wide screen: "sidebar", "header", "dock"
//   (floating at the bottom), "console" (relief/Console) or "shelf"
//   (clay/Shelf)
// - shortNames: the navigation says "Today" for Dashboard, as phones do
// - stretchNav: the sidebar's highlight stretches to the page you open
//   (glass/StretchHighlight)
// - panelsLeave: dialogs move away when they close (hooks/useSlideOut)
// - pageInHeader: the top bar shows the open page's name
// - calendar: "side" (a month, the filters and what's overdue beside it),
//   "strip" (the month as a row of days above it) or "bare" (only the
//   filters). spotlight: the picked day has the widest column.
// - startTimes: a routine's start time stands in the margin
// - today: heading (of the groups in its list: h2 when they sit right under
//   the page's h1), routinesApart (a card of their own), plainProjects (the
//   starred projects share one card)
// - bar: the browser bar's colour, as [dark, light], and page: the page's,
//   when that's another one. coldBar: your accent leaves them alone
// - accents: its own colour (value null), then suggestions that suit it
// - fillsButtons: primary buttons are filled with the accent
// - ground: what the accent must stay readable on, as [light, dark]
export const LOOKS = [
  {
    value: "planner", label: "Planner",
    text: "Paper pages in a green cover, with a sidebar and a day page for Today.",
    sheet: () => import("../styles/planner.css?inline"),
    nav: "sidebar", calendar: "strip", startTimes: true, fillsButtons: true,
    today: { heading: "h2", plainProjects: true },
    bar: ["#133b30", "#1b4d3e"],
    page: ["#0d1110", "#e7ebe8"],
    accents: [
      { value: null, label: "Ink green", hex: "#1d6b53" },
      { value: "#0f766e", label: "Teal" },
      { value: "#1f63a8", label: "Ocean" },
      { value: "#7c3a8c", label: "Plum" },
      { value: "#b4532a", label: "Rust" },
      { value: "#4a5568", label: "Slate" },
    ],
  },
  {
    value: "glass", label: "Glass",
    text: "Liquid glass over a picture you choose: controls that bend what is behind them, widgets on Today.",
    sheet: () => import("../styles/glass.css?inline"),
    nav: "sidebar", shortNames: true, pageInHeader: true, coldBar: true, stretchNav: true, panelsLeave: true,
    today: { routinesApart: true },
    bar: ["#0c1433", "#c9dcf5"],
    accents: [
      { value: null, label: "Blue", hex: "#0066d6" },
      { value: "#8e44d9", label: "Purple" },
      { value: "#d6336c", label: "Pink" },
      { value: "#e07000", label: "Orange" },
      { value: "#2e9c48", label: "Green" },
      { value: "#6e6e78", label: "Graphite" },
    ],
  },
  {
    value: "focus", label: "Focus",
    text: "Calm graphite with one blue accent. The next task in the spotlight, pages in a dock.",
    sheet: () => import("../styles/focus.css?inline"),
    nav: "dock", pageInHeader: true, calendar: "bare", spotlight: true,
    today: { heading: "h2" },
    bar: ["#121314", "#f7f7f8"],
    accents: [
      { value: null, label: "Cobalt", hex: "#3157e0" },
      { value: "#6d4fd8", label: "Violet" },
      { value: "#0d8a7d", label: "Teal" },
      { value: "#c93e66", label: "Rose" },
      { value: "#d0611b", label: "Orange" },
      { value: "#2f8a4e", label: "Green" },
    ],
  },
  {
    value: "stone", label: "Stone",
    text: "Pale stone and white pages, amber for today and progress. Small type, lots of air.",
    sheet: () => import("../styles/stone.css?inline"),
    nav: "sidebar", shortNames: true,
    today: { heading: "h2" },
    bar: ["#1b1a17", "#eeede9"],
    accents: [
      { value: null, label: "Amber", hex: "#c27712" },
      { value: "#b4532f", label: "Terracotta" },
      { value: "#6b7a2a", label: "Olive" },
      { value: "#4f7d5c", label: "Sage" },
      { value: "#b04a62", label: "Clay rose" },
      { value: "#4b58a8", label: "Dusk blue" },
    ],
  },
  {
    value: "relief", label: "Relief",
    text: "One soft moulded surface. A console with a keypad on the right, a dial for your day and pads to press.",
    sheet: () => import("../styles/relief.css?inline"),
    nav: "console", calendar: "bare", fillsButtons: true, ground: ["#e3e8ed", "#262b31"],
    today: { routinesApart: true },
    bar: ["#262b31", "#e3e8ed"],
    accents: [
      { value: null, label: "Petrol", hex: "#0a6577" },
      { value: "#a3266d", label: "Magenta" },
      { value: "#6a46c9", label: "Violet" },
      { value: "#a8501c", label: "Copper" },
      { value: "#4d6b1f", label: "Moss" },
      { value: "#4c5561", label: "Graphite" },
    ],
  },
  {
    value: "clay", label: "Clay",
    text: "Puffy modelling clay, a colour for every page. Pages on a shelf of blocks, a ball for each thing to do.",
    sheet: () => import("../styles/clay.css?inline"),
    nav: "shelf", fillsButtons: true, ground: ["#f3dcd2", "#4a3a52"],
    today: { routinesApart: true },
    bar: ["#2a1f30", "#fbe4da"],
    accents: [
      { value: null, label: "Blueberry", hex: "#3d4fb8" },
      { value: "#b0245c", label: "Raspberry" },
      { value: "#7a3fa0", label: "Plum" },
      { value: "#1f6b57", label: "Pine" },
      { value: "#8a4a22", label: "Cocoa" },
      { value: "#4d4658", label: "Ink" },
    ],
  },
  {
    value: "brim", label: "Brim",
    text: "The page fills up with what's left and drains as you tick things off. Big type and open space, with or without a grid.",
    sheet: () => import("../styles/brim.css?inline"),
    shortNames: true, ground: ["#cbe84c", "#2b5230"],
    today: { heading: "h2" },
    bar: ["#0d1510", "#eff3e4"],
    accents: [
      { value: null, label: "Lime", hex: "#cbe84c" },
      { value: "#ffb38a", label: "Apricot" },
      { value: "#ff9dbb", label: "Rose" },
      { value: "#c3a6ff", label: "Lilac" },
      { value: "#86cdf5", label: "Sky" },
      { value: "#6fdcc0", label: "Mint" },
    ],
    kindsLabel: "Layout",
    kinds: [
      { value: "brim", label: "Lines", text: "No grid. Big type straight on the page, and the whole page drains." },
      { value: "brim-bento", label: "Bento", text: "Today in tiles. The first card of every page drains.", kindsLabel: "Bento style", kinds: [
        { value: "brim-bento", label: "Normal", text: "Your tasks in the big tile, the rest in smaller ones around it." },
        { value: "brim-mosaic", label: "Mosaic", text: "Three columns, with your tasks in the middle." },
        { value: "brim-banner", label: "Banner", text: "The day across the top, everything else in tiles below." },
      ] },
    ],
  },
  {
    value: "cozy", label: "Cozy",
    text: "Cold outside, warm inside. Soft plain cards, roomy rows and a small scene on Today. Pick the kind you like.",
    sheet: () => import("../styles/cozy.css?inline"),
    shortNames: true, coldBar: true, fillsButtons: true,
    today: { heading: "h2" },
    kinds: [
      {
        value: "cozy-scarf", label: "Scarf", text: "Pages on a scarf across the top. Snow outside the window.",
        nav: "header", bar: ["#111c2e", "#dce7f1"],
        accents: [
          { value: null, label: "Mulberry", hex: "#a12f57" },
          { value: "#2f6b4f", label: "Pine" },
          { value: "#2f5d92", label: "Fjord" },
          { value: "#6a4a9c", label: "Heather" },
          { value: "#a4551c", label: "Cinnamon" },
          { value: "#5c6470", label: "Grey wool" },
        ],
      },
      {
        value: "cozy-cabin", label: "Cabin", text: "A walnut sidebar and a fire in the fireplace.",
        nav: "sidebar", bar: ["#221a15", "#e2e6ea"],
        accents: [
          { value: null, label: "Ember", hex: "#9d3e00" },
          { value: "#2f6b4f", label: "Pine" },
          { value: "#8c2f39", label: "Cranberry" },
          { value: "#2f5d92", label: "Denim" },
          { value: "#7a6a1c", label: "Moss" },
          { value: "#5c6470", label: "Stone" },
        ],
      },
      {
        value: "cozy-tea", label: "Tea", text: "Pages on a wooden tray at the bottom. Rain outside.",
        nav: "dock", bar: ["#092020", "#dae9e9"],
        accents: [
          { value: null, label: "Rain", hex: "#0c6d72" },
          { value: "#4d7a35", label: "Matcha" },
          { value: "#a4551c", label: "Rooibos" },
          { value: "#a13d6a", label: "Hibiscus" },
          { value: "#4a5fa8", label: "Earl Grey" },
          { value: "#6b5a4c", label: "Oolong" },
        ],
      },
      {
        value: "cozy-lantern", label: "Lantern", text: "The open page is a lit lantern. Northern lights outside.",
        nav: "header", bar: ["#1e172e", "#e6e3f4"],
        accents: [
          { value: null, label: "Heather", hex: "#6e48a4" },
          { value: "#1f7a63", label: "Aurora" },
          { value: "#2f5fae", label: "Polar blue" },
          { value: "#b03a6b", label: "Fireweed" },
          { value: "#a4551c", label: "Campfire" },
          { value: "#5a6072", label: "Slate" },
        ],
      },
    ],
  },
  {
    value: "classic", label: "Classic",
    text: "The original look: indigo, rounded cards and tabs across the top.",
    sheet: () => import("../styles/classic.css?inline"),
    fillsButtons: true,
    bar: ["#0f1014", "#ffffff"],
    accents: [
      { value: null, label: "Indigo", hex: "#5b5bd6" },
      { value: "#2563eb", label: "Blue" },
      { value: "#0f8b8d", label: "Teal" },
      { value: "#c7368f", label: "Pink" },
      { value: "#dc5f1c", label: "Orange" },
      { value: "#2f9e5b", label: "Green" },
    ],
  },
];

export const DEFAULT = "planner";

const PLAIN = { nav: "header", calendar: "side", today: {}, kindsLabel: "Kind" };

// Every look there is, by value, with what it has from its theme.
const all = new Map();
function add(record, from) {
  const { kinds, ...own } = record;
  const look = { ...from, ...own };
  if (!kinds) all.set(record.value, { ...look, page: look.page ?? look.bar });
  else kinds.forEach((kind) => add(kind, look));
}
LOOKS.forEach((theme) => add(theme, PLAIN));

export const LOOK_VALUES = [...all.keys()];
export const valid = (value) => all.has(value);
export const lookOf = (value) => all.get(value);
// The theme a look belongs to: "cozy" or "brim" for their kinds, itself for the rest.
export const themeOf = (value) => value.split("-")[0];
// The look whose colours it uses: Brim's layouts share one accent, Cozy's
// kinds each have their own.
export const accentOf = (value) => (themeOf(value) === "brim" ? "brim" : value);
// The one a theme starts on.
export const firstLook = (theme) => LOOK_VALUES.find((v) => themeOf(v) === theme);
