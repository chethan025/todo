import { useState } from "react";

// The scene on Today in the Cozy look, one per kind: Scarf's snowy window,
// Cabin's fireplace, Tea's rainy window and Lantern's tent under the northern
// lights. The colours are tokens in styles/cozy.css, so each is a bright day
// in light and a night in dark. It never carries information. The scene is a
// button that stops and starts its movement.
const FLAKES = [
  [34, 18, 2.6], [78, 96, 1.8], [112, 44, 3.2], [150, 150, 2.2], [186, 12, 1.8], [214, 108, 2.8], [248, 62, 2],
  [282, 168, 3], [318, 30, 2.4], [344, 122, 1.8], [386, 76, 3], [418, 154, 2], [448, 20, 2.6], [482, 104, 2.2],
];
const FAR = [
  [52, 60, 1.4], [96, 140, 1.2], [132, 88, 1.5], [170, 30, 1.2], [204, 170, 1.4], [238, 20, 1.3], [268, 116, 1.5],
  [304, 78, 1.2], [336, 176, 1.4], [366, 14, 1.3], [402, 110, 1.5], [436, 60, 1.2], [470, 150, 1.4], [494, 40, 1.2],
];
const RAIN = [[40, 20], [92, 120], [128, 60], [176, 160], [210, 34], [246, 104], [290, 150], [322, 50], [360, 118], [402, 24], [440, 90], [480, 152]];
// Drawn twice, one window height apart, so the fall loops without a jump.
const Snow = ({ flakes, className }) => (
  <g className={className}>
    {[0, -200].map((dy) => flakes.map(([x, y, r]) => <circle key={`${x}${dy}`} cx={x} cy={y + dy + 12} r={r} />))}
  </g>
);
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
const Mug = ({ x = 0, y = 0 }) => (
  <g transform={`translate(${x} ${y})`}>
    <path className="cw-steam" d="M404 158q-8-9 0-18t0-18m18 36q-8-9 0-18t0-18" />
    <path className="cw-handle" d="M440 178h9q12 0 12 12t-12 12h-10" />
    <path className="cw-mug" d="M386 168h55v34q0 15-15 15h-25q-15 0-15-15Z" />
    <path className="cw-mug-knit" d="m386 184 6.9 7 6.9-7 6.9 7 6.9-7 6.9 7 6.9-7 6.9 7 6.7-7m-55 10 6.9 7 6.9-7 6.9 7 6.9-7 6.9 7 6.9-7 6.9 7 6.7-7" />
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
      <path className="cw-far" d="M0 136 62 92l34 24 58-50 48 40 44-28 66 48 52-32 58 40 98-46v124H0Z" />
      <path className="cw-mid" d="M0 158q90-40 190-12t190-10 140 14v62H0Z" />
      <Pine x={214} y={160} s={0.72} />
      <Pine x={250} y={166} s={0.95} />
      <Pine x={458} y={170} s={1.05} />
      <g className="cw-cabin">
        <path className="cw-smoke" d="M356 96q-9-9 0-18t-1-19" />
        <rect className="cw-wall" x="349" y="98" width="13" height="26" />
        <path className="cw-wall" d="M298 136h86v44h-86Z" />
        <path className="cw-roof" d="M286 140 312 108q3-4 8-4h42q5 0 8 4l26 32q-6 6-12 0-6 6-13 0-7 6-14 0-7 6-14 0-7 6-14 0-7 6-14 0-8 6-14 0-7 5-15 0Z" />
        <rect className="cw-lit" x="311" y="150" width="18" height="16" rx="2" />
        <path className="cw-lit" d="M348 180v-22q0-8 9-8t9 8v22Z" />
      </g>
      <path className="cw-near" d="M0 188q110-32 236-10t284-14v60H0Z" />
      <Snow className="cw-flakes far" flakes={FAR} />
      <Snow className="cw-flakes" flakes={FLAKES} />
      <path className="cw-drift" d="M16 212v-20q30-4 52 6t58 8 72 6Zm244 0q34-1 64-8t70-2 66-10 44-4v24Z" />
    </Window>
    <Cat />
    <Mug />
  </>
);

const Stocking = ({ x }) => (
  <g transform={`translate(${x} 58)`}>
    <path className="cw-yarn" d="M0 8h22v28l12 9q7 6 1 12-5 5-13 2L3 50q-3-2-3-6Z" />
    <rect className="cw-cream" x="-3" width="28" height="13" rx="5" />
  </g>
);
const Cabin = () => (
  <>
    <rect className="cw-stone" x="70" y="52" width="380" height="184" rx="10" />
    {[[78, 62, 62], [146, 62, 40], [78, 90, 38], [122, 90, 34], [78, 118, 52], [78, 146, 30], [114, 146, 34], [78, 174, 48], [78, 202, 34], [118, 202, 30]].map(([x, y, w]) => (
      <g key={`${x}${y}`} className="cw-stone-2">
        <rect x={x} y={y} width={w} height="22" rx="7" />
        <rect x={520 - x - w} y={y} width={w} height="22" rx="7" />
      </g>
    ))}
    <path className="cw-dark" d="M160 236V142q0-52 52-52h96q52 0 52 52v94Z" />
    <path className="cw-flame" d="M212 214q-14-30 8-52 2 14 10 18 0-34 32-56-4 26 16 42 6-6 5-18 24 28 14 66Z" />
    <path className="cw-flame b" d="M228 214q-8-22 8-36 4 8 8 8 2-22 18-34 2 20 14 30 6 14 0 32Z" />
    <path className="cw-flame c" d="M246 214q-4-16 14-30 14 14 8 30Z" />
    <path className="cw-wood" d="M200 208h112q9 0 9 8t-9 8H200q-9 0-9-8t9-8Z" />
    <path className="cw-wood-2" d="M214 220h98q8 0 8 8t-8 8H208q-8 0-8-8t14-8Z" />
    <rect className="cw-wood" x="44" y="34" width="432" height="22" rx="7" />
    <rect className="cw-wood-2" x="60" y="54" width="400" height="7" />
    <Stocking x={92} /><Stocking x={370} /><Stocking x={412} />
    <g className="cw-cream"><rect x="96" y="12" width="13" height="22" rx="3" /><rect x="116" y="4" width="13" height="30" rx="3" /></g>
    <path className="cw-lamp" d="M102 0q6 8 0 11-6-3 0-11Zm20-8q6 8 0 11-6-3 0-11Z" />
    <path className="cw-leaf" d="m412-6 12 16h-6l14 15h-40l14-15h-6Z" />
    <rect className="cw-yarn" x="404" y="25" width="16" height="9" rx="2" />
    <ellipse className="cw-yarn" cx="260" cy="246" rx="230" ry="16" />
    <ellipse className="cw-cream" cx="260" cy="246" rx="206" ry="10" />
    <ellipse className="cw-yarn" cx="260" cy="246" rx="192" ry="7" />
    <Cat x={6} y={28} />
  </>
);

const Rain = ({ className }) => (
  <path className={className} d={[0, -200].map((dy) => RAIN.map(([x, y]) => `M${x} ${y + dy}l-4 17`).join("")).join("")} />
);
const Tea = () => (
  <>
    <Window>
      <path className="cw-roofs" d="M0 124h34l22-22 22 22h20V88h40v28l30-26 30 26h16V76h44v40h22l26-24 26 24h20V84h38v38l32-28 32 28h50v92H0Z" />
      <path className="cw-roofs near" d="M0 164h30l34-30 34 30h28v-30h46v30l40-32 40 32h30v-22h52v22l36-32 36 32h30v-26h40v26h44v50H0Z" />
      <path className="cw-lit" d="M52 152h10v12H52Zm18 0h10v12H70Zm68-4h10v12h-10Zm66 6h10v12h-10Zm90 0h10v12h-10Zm74-2h10v12h-10Zm72 4h10v12h-10Z" />
      <Rain className="cw-rain far" />
      <g transform="translate(18 0)"><Rain className="cw-rain" /></g>
    </Window>
    <Cat x={-14} />
    <path className="cw-wood" d="M214 200h78v17h-78Z" /><path className="cw-yarn" d="M222 184h66v16h-66Z" /><path className="cw-cream" d="M218 170h58v14h-58Z" />
    <path className="cw-steam" d="M352 122q-8-9 0-18t0-18" />
    <path className="cw-handle" d="M384 170q26-8 26 14t-28 22" />
    <path className="cw-mug" d="M322 176 302 158q-4-4-9-1l5 8 18 36Z" />
    <path className="cw-mug" d="M314 186q0-38 38-38t38 38q0 31-24 31h-28q-24 0-24-31Z" />
    <path className="cw-cream" d="M330 150q22-14 44 0Z" /><circle className="cw-cream" cx="352" cy="140" r="6" />
    <path className="cw-mug-knit" d="m317 180 7 7 7-7 7 7 7-7 7 7 7-7 7 7 7-7 7 7 7-7" />
    <path className="cw-leaf" d="M456 178q-30-10-32-40 28 2 32 34 0-40 22-56 14 30-14 56 10-20 32-20-4 24-34 28Z" />
    <path className="cw-cream" d="M434 176h48l-7 41h-34Z" />
  </>
);

const Lantern = () => (
  <>
    <Sky />
    <clipPath id="cw-tent"><rect width="520" height="252" rx="28" /></clipPath>
    <g clipPath="url(#cw-tent)">
      <rect width="520" height="252" fill="url(#cw-sky)" />
      <path className="cw-aurora b" d="M60 92q80-54 170-18t230-30" />
      <path className="cw-aurora" d="M90 62q90 44 180 0t200 16" />
      <g className="cw-star">{[[150, 34], [196, 18], [240, 44], [286, 24], [332, 54], [372, 22], [220, 92], [310, 100], [400, 88]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2" />)}</g>
      <path className="cw-far" d="M0 170 120 104l52 34 60-44 70 50 60-34 160 60v90H0Z" />
      <path className="cw-mid" d="M0 190q130-40 260-12t260-10v90H0Z" />
      <Pine x={170} y={186} /><Pine x={204} y={180} s={0.7} /><Pine x={352} y={184} s={0.9} />
      <path className="cw-near" d="M0 206q130-20 260-8t260-6v70H0Z" />
      <path className="cw-flame" d="M252 206q-8-20 14-40 20 18 12 40Z" /><path className="cw-flame c" d="M259 206q-3-11 7-22 9 10 6 22Z" />
      <path className="cw-wall" d="m244 202 44 10-2 7-44-10Zm44 0-44 10 2 7 44-10Z" />
      <path className="cw-tent" d="M0 0h260Q170 70 130 252H0Z" /><path className="cw-tent" d="M520 0H260q90 70 130 252h130Z" />
      <path className="cw-tent-2" d="M260 0Q170 70 130 252h-22Q144 80 214 0Zm0 0q90 70 130 252h22Q376 80 306 0Z" />
      <path className="cw-cord" d="M0 34q90 40 170 10m180 0q80 30 170-10" />
      {[[52, 54], [118, 60], [402, 60], [468, 54]].map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}><path className="cw-tent-2" d="M-8 2h16v6H-8Z" /><rect className="cw-lamp" x="-11" y="8" width="22" height="26" rx="8" /></g>
      ))}
      <path className="cw-tent-2" d="M0 226q130-18 260-6t260-4v40H0Z" /><path className="cw-cord" d="M0 238q130-16 260-6t260-4" />
      <Cat x={30} y={17} /><Mug x={-34} y={17} />
    </g>
  </>
);

const SCENES = {
  "cozy-scarf": { Scene: Scarf, name: "Snow outside the window", stop: "Stop the snow", start: "Let it snow" },
  "cozy-cabin": { Scene: Cabin, name: "Fire in the fireplace", stop: "Calm the fire", start: "Stir the fire", box: "30 -14 460 278" },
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
