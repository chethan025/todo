import { useState } from "react";

// The window on Today in the Cozy look: snow outside, a cat and a hot drink
// on the sill inside. The colours are tokens in styles/cozy.css, so it is a
// snowy morning in light and a lit-up night in dark. It never carries
// information. The window is a button that stops and starts the snow.
const FLAKES = [
  [34, 18, 2.6], [78, 96, 1.8], [112, 44, 3.2], [150, 150, 2.2], [186, 12, 1.8], [214, 108, 2.8], [248, 62, 2],
  [282, 168, 3], [318, 30, 2.4], [344, 122, 1.8], [386, 76, 3], [418, 154, 2], [448, 20, 2.6], [482, 104, 2.2],
];
const FAR = [
  [52, 60, 1.4], [96, 140, 1.2], [132, 88, 1.5], [170, 30, 1.2], [204, 170, 1.4], [238, 20, 1.3], [268, 116, 1.5],
  [304, 78, 1.2], [336, 176, 1.4], [366, 14, 1.3], [402, 110, 1.5], [436, 60, 1.2], [470, 150, 1.4], [494, 40, 1.2],
];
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

export default function CozyWindow() {
  const [still, setStill] = useState(false);
  return (
    <button type="button" className={`cozy-window ${still ? "still" : ""}`} onClick={() => setStill(!still)}
      aria-label="Snow outside the window" aria-pressed={!still} title={still ? "Let it snow" : "Stop the snow"}>
      <svg viewBox="0 0 520 262" aria-hidden="true">
        <defs>
          <clipPath id="cw-pane"><rect x="16" y="12" width="488" height="200" rx="16" /></clipPath>
          <linearGradient id="cw-sky" x2="0" y2="1">
            <stop className="cw-sky-top" /><stop offset="1" className="cw-sky-low" />
          </linearGradient>
        </defs>
        <g clipPath="url(#cw-pane)">
          <rect x="16" y="12" width="488" height="200" fill="url(#cw-sky)" />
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
        </g>
        <path className="cw-bars" d="M260 12v200M16 96h488" />
        <rect className="cw-frame" x="16" y="12" width="488" height="200" rx="16" />
        <rect className="cw-sill" x="2" y="216" width="516" height="24" rx="12" />
        <path className="cw-sill-edge" d="M16 240h488l-8 12H24Z" />
        <g className="cw-cat">
          <path className="cw-fur" d="M66 217c-7-34 18-58 58-58 42 0 66 24 62 58Z" />
          <path className="cw-fur-2" d="M128 160q8 9 6 21m12-17q8 8 7 19m11-11q7 6 8 15" />
          <path className="cw-fur" d="M54 188c0-6-1-16 2-22 6 1 11 5 14 9q8-2 16 0c3-4 8-8 14-9 3 6 2 16 2 22 4 17-8 29-24 29s-28-12-24-29Z" />
          <path className="cw-ear" d="M59 180q-1-5 0-9 5 2 8 6Zm38 0q1-5 0-9-5 2-8 6Z" />
          <path className="cw-face" d="M63 196q5 4 10 0m10 0q5 4 10 0m-17 6 2 2 2-2m-2 2v3" />
          <path className="cw-tail" d="M182 206q2 6-14 6h-52" />
        </g>
        <g>
          <path className="cw-steam" d="M404 158q-8-9 0-18t0-18m18 36q-8-9 0-18t0-18" />
          <path className="cw-handle" d="M440 178h9q12 0 12 12t-12 12h-10" />
          <path className="cw-mug" d="M386 168h55v34q0 15-15 15h-25q-15 0-15-15Z" />
          <path className="cw-mug-knit" d="m386 184 6.9 7 6.9-7 6.9 7 6.9-7 6.9 7 6.9-7 6.9 7 6.7-7m-55 10 6.9 7 6.9-7 6.9 7 6.9-7 6.9 7 6.9-7 6.9 7 6.7-7" />
        </g>
      </svg>
    </button>
  );
}
