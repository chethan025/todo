import { useState } from "react";

// The scene on Today in the Cozy look, one per kind: Scarf's snowy window,
// Cabin's fireplace, Tea's rainy window and Lantern's tent under the northern
// lights. The colours are tokens in styles/cozy.css, so each is a bright day
// in light and a night in dark. It never carries information. The scene is a
// button that stops and starts its movement.
const FLAKES = [
  [40, 18, 2.6], [96, 128, 2], [150, 60, 3], [204, 176, 2.2], [236, 24, 2], [290, 104, 2.8],
  [330, 160, 2], [372, 44, 2.6], [424, 132, 3], [476, 76, 2.2],
];
const RAIN = [[52, 20], [104, 120], [160, 60], [214, 170], [262, 34], [318, 110], [370, 156], [420, 50], [474, 118]];
// The falling things are drawn twice, one window height apart, so the fall
// loops without a jump.
const Pine = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path className="cw-pine" d="M0-62 13-38H7L20-18h-7L27 4H-27L-13-18h-7L-7-38h-6Z" />
    <path className="cw-snow" d="M0-62 13-38q-6-5-9 0-4-6-8 0-4-5-9 0ZM20-18q-6-5-9 0-5-6-10 0-5-6-10 0-5-5-11 0l5-7h30Z" />
  </g>
);

const Cat = ({ x = 0, y = 0 }) => (
  <g transform={`translate(${x} ${y})`}>
    <g className="cw-cat">
      <path className="cw-fur" d="M66 217c-7-34 18-58 58-58 42 0 66 24 62 58Z" />
      <path className="cw-fur-2" d="M128 160q8 9 6 21m12-17q8 8 7 19m11-11q7 6 8 15" />
      <path className="cw-fur" d="M54 188c0-6-1-16 2-22 6 1 11 5 14 9q8-2 16 0c3-4 8-8 14-9 3 6 2 16 2 22 4 17-8 29-24 29s-28-12-24-29Z" />
      <path className="cw-ear" d="M59 180q-1-5 0-9 5 2 8 6Zm38 0q1-5 0-9-5 2-8 6Z" />
      <path className="cw-face" d="M63 196q5 4 10 0m10 0q5 4 10 0m-17 6 2 2 2-2m-2 2v3" />
      <path className="cw-tail" d="M182 206q2 6-14 6h-52" />
    </g>
  </g>
);
const Sky = () => (
  <defs>
    <clipPath id="cw-pane"><rect x="16" y="12" width="488" height="200" rx="16" /></clipPath>
    <linearGradient id="cw-sky" x2="0" y2="1">
      <stop className="cw-sky-top" /><stop offset="1" className="cw-sky-low" />
    </linearGradient>
  </defs>
);
// The window's bars, frame and sill, over the view (children).
const Window = ({ children }) => (
  <>
    <Sky />
    <g clipPath="url(#cw-pane)">
      <rect x="16" y="12" width="488" height="200" fill="url(#cw-sky)" />
      {children}
    </g>
    <path className="cw-bars" d="M260 12v200M16 96h488" />
    <rect className="cw-frame" x="16" y="12" width="488" height="200" rx="16" />
    <rect className="cw-sill" x="2" y="216" width="516" height="24" rx="12" />
    <path className="cw-sill-edge" d="M16 240h488l-8 12H24Z" />
  </>
);

const Scarf = () => (
  <>
    <Window>
      <circle className="cw-sun" cx="392" cy="52" r="17" />
      <path className="cw-far" d="M0 158q90-46 190-16t190-10 140 14v66H0Z" />
      <Pine x={352} y={176} s={0.75} /><Pine x={394} y={182} s={1.05} />
      <path className="cw-near" d="M0 188q110-32 236-10t284-14v60H0Z" />
      <g className="cw-flakes">
        {[0, -200].map((dy) => FLAKES.map(([x, y, r]) => <circle key={`${x}${dy}`} cx={x} cy={y + dy + 12} r={r} />))}
      </g>
    </Window>
    <Cat />
  </>
);

const Cabin = () => (
  <>
    <rect className="cw-stone" x="82" y="52" width="356" height="184" rx="8" />
    <path className="cw-dark" d="M160 236V142q0-52 52-52h96q52 0 52 52v94Z" />
    <path className="cw-flame" d="M212 214q-14-30 8-52 2 14 10 18 0-34 32-56-4 26 16 42 6-6 5-18 24 28 14 66Z" />
    <path className="cw-flame b" d="M234 214q-6-20 8-32 4 8 6 8 4-20 16-30 4 20 12 28 6 12 0 26Z" />
    <path className="cw-wood" d="M204 210h112q9 0 9 9t-9 9H204q-9 0-9-9t9-9Z" />
    <rect className="cw-wood" x="56" y="34" width="408" height="22" rx="7" />
    <rect className="cw-yarn" x="40" y="236" width="440" height="12" rx="6" />
    <Cat x={6} y={24} />
  </>
);

const Tea = () => (
  <>
    <Window>
      <path className="cw-far" d="M0 150h34l34-30 34 30h28v-30h46v30l40-32 40 32h30v-22h52v22l36-32 36 32h30v-26h40v26h44v64H0Z" />
      <path className="cw-lit" d="M138 140h10v12h-10Zm168 6h10v12h-10Zm146 2h10v12h-10Z" />
      <path className="cw-rain" d={[0, -200].map((dy) => RAIN.map(([x, y]) => `M${x} ${y + dy}l-4 17`).join("")).join("")} />
    </Window>
    <Cat />
    <path className="cw-steam" d="M392 122q-8-9 0-18t0-18" />
    <path className="cw-handle" d="M424 170q26-8 26 14t-28 22" />
    <path className="cw-mug" d="M362 176 342 158q-4-4-9-1l5 8 18 36Z" />
    <path className="cw-mug" d="M354 186q0-38 38-38t38 38q0 31-24 31h-28q-24 0-24-31Z" />
    <path className="cw-cream" d="M370 150q22-14 44 0Z" /><circle className="cw-cream" cx="392" cy="140" r="6" />
  </>
);

const Lantern = () => (
  <>
    <Sky />
    <clipPath id="cw-tent"><rect width="520" height="252" rx="28" /></clipPath>
    <g clipPath="url(#cw-tent)">
      <rect width="520" height="252" fill="url(#cw-sky)" />
      <path className="cw-aurora" d="M90 74q90 44 180 0t200 16" />
      <g className="cw-snow">{[[204, 34], [256, 48], [300, 26], [332, 62]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2.4" />)}</g>
      <path className="cw-far" d="M0 180q130-54 260-16t260-14v100H0Z" />
      <Pine x={316} y={194} s={0.8} /><Pine x={350} y={200} s={1.05} />
      <path className="cw-near" d="M0 206q130-20 260-8t260-6v70H0Z" />
      <path className="cw-tent" d="M0 0h260Q170 70 130 252H0ZM520 0H260q90 70 130 252h130Z" />
      <path className="cw-floor" d="M0 226q130-18 260-6t260-4v40H0Z" />
      <Cat x={104} y={17} />
    </g>
  </>
);

const SCENES = {
  "cozy-scarf": { Scene: Scarf, name: "Snow outside the window", stop: "Stop the snow", start: "Let it snow" },
  "cozy-cabin": { Scene: Cabin, name: "Fire in the fireplace", stop: "Calm the fire", start: "Stir the fire", box: "36 26 448 230" },
  "cozy-tea": { Scene: Tea, name: "Rain outside the window", stop: "Stop the rain", start: "Let it rain" },
  "cozy-lantern": { Scene: Lantern, name: "Northern lights outside the tent", stop: "Still the lights", start: "Move the lights", box: "0 0 520 252" },
};

export default function CozyWindow({ look }) {
  const [still, setStill] = useState(false);
  const { Scene, name, stop, start, box = "0 0 520 262" } = SCENES[look] ?? SCENES["cozy-scarf"];
  return (
    <button type="button" className={`cozy-window ${still ? "still" : ""}`} onClick={() => setStill(!still)}
      aria-label={name} aria-pressed={!still} title={still ? start : stop}>
      <svg viewBox={box} aria-hidden="true"><Scene /></svg>
    </button>
  );
}
