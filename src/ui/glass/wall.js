// The Glass look's background pictures: a sky with a glow, and a few plain
// shapes over it, in the picture's seven colours (--wall-*, lib/accent.js).
// Each is drawn as an SVG image, as that is what both the page and the glass
// in front of it can draw, blur included.

export const PICTURES = [
  { value: "hills", label: "Hills" },
  { value: "waves", label: "Waves" },
  { value: "peaks", label: "Peaks" },
  { value: "arches", label: "Arches" },
  { value: "orbs", label: "Orbs" },
  { value: "plain", label: "Plain" },
];

// How far shapes run past the picture's edges, so a blur never fades there.
const OVER = 300;

const fade = (id, from, to, end = 1) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${from}"/><stop offset="${end}" stop-color="${to}"/></linearGradient>`;
const ellipse = (cx, cy, rx, ry, fill) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}"/>`;

// Shapes for a picture w by h. a, b, c: gradients over a shape's height, from
// the lightest to the darkest hill colour.
const SHAPES = {
  hills: (w, h) =>
    ellipse(w * 0.2, h * 1.03, w * 0.5, h * 0.45, "url(#a)") +
    ellipse(w * 0.845, h * 1.11, w * 0.525, h * 0.45, "url(#b)") +
    ellipse(w * 0.35, h * 1.17, w * 0.55, h * 0.35, "url(#c)"),
  waves: (w, h) => {
    const q = Math.max(w, 900) / 4.4; // a quarter of a wave
    const wave = (y, up, shift, fill) =>
      `<path d="M${-OVER - q * 4 + shift * q} ${h * y}q${q / 2} ${-up} ${q} 0${`t${q} 0`.repeat(16)}V${h + OVER * 2}H${-OVER - q * 4}z" fill="${fill}"/>`;
    return wave(0.5, h * 0.1, 0, "url(#d)") + wave(0.62, h * 0.11, 0.7, "url(#a)") +
      wave(0.75, h * 0.1, 1.5, "url(#b)") + wave(0.88, h * 0.08, 0.3, "url(#c)");
  },
  peaks: (w, h) => {
    const m = Math.min(w, h);
    const peak = (x, y, wide, fill) => {
      const [half, low] = [m * wide, h + OVER * 2];
      const drop = (low - h * y) / (h * (1 - y)); // the slope carries on below the edge
      return `<path d="M${w * x} ${h * y}L${w * x + half * drop} ${low}H${w * x - half * drop}z" fill="${fill}"/>`;
    };
    return `<circle cx="${w * 0.7}" cy="${h * 0.3}" r="${m * 0.13}" fill="url(#d)"/>` +
      peak(0.26, 0.46, 0.62, "url(#a)") + peak(0.8, 0.56, 0.56, "url(#b)") + peak(0.46, 0.74, 0.5, "url(#c)");
  },
  arches: (w, h) => {
    const m = Math.min(w * 0.85, h * 0.72);
    return [[1, "url(#a)"], [0.78, "url(#d)"], [0.56, "url(#b)"], [0.34, "url(#c)"]]
      .map(([r, fill]) => ellipse(w / 2, h, m * r, m * r, fill)).join("");
  },
  orbs: (w, h) => {
    const m = Math.sqrt(w * h);
    return [[0.8, 0.26, 0.2, "url(#d)"], [0.14, 0.56, 0.25, "url(#a)"], [0.62, 0.92, 0.3, "url(#b)"], [0.42, 0.33, 0.06, "url(#a)"]]
      .map(([x, y, r, fill]) => ellipse(w * x, h * y, m * r, m * r, fill)).join("");
  },
  plain: () => "",
};

// The picture as an image address. colors: { top, sky, low, glow, hills: [3] };
// blur: 0 (crisp) to 100 (the shapes melt into the sky).
export function pictureUrl(name, colors, { width: w, height: h, blur = 0 }) {
  const { top, sky, low, glow, hills: [h1, h2, h3] } = colors;
  const plain = name === "plain";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>` +
    `<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${top}"/>` +
    (plain ? `<stop offset="1" stop-color="${sky}"/>` : `<stop offset=".38" stop-color="${sky}"/><stop offset=".72" stop-color="${low}"/>`) +
    `</linearGradient><radialGradient id="g"><stop stop-color="${glow}"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient>` +
    fade("a", h1, h2, 0.6) + fade("b", h2, h3, 0.5) + fade("c", h3, h3) + fade("d", glow, low) +
    `<filter id="f" filterUnits="userSpaceOnUse" x="${-OVER}" y="${-OVER}" width="${w + OVER * 2}" height="${h + OVER * 2}" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="${blur}"/></filter></defs>` +
    `<rect width="${w}" height="${h}" fill="url(#s)"/>` +
    (plain ? "" : ellipse(w * 0.68, h * 0.62, w * 0.55, h * 0.4, "url(#g)")) +
    `<g${blur ? ' filter="url(#f)"' : ""}>${SHAPES[name](w, h)}</g></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
