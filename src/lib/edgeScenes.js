// What is drawn on a canvas around and behind an event's card
// (ui/EdgeScene.jsx), by animation. Each draws one moment: `t` in seconds,
// on a box w × h with corner radius r; `n` is how much (0.6 to 1.6) and
// `color` the type's colour as "r, g, b".
import { ROOM, drawLightning, edge, hash } from "./lightning";

const TAU = Math.PI * 2;

function begin(ctx, w, h) {
  ctx.clearRect(0, 0, w + 2 * ROOM, h + 2 * ROOM);
  ctx.save();
  ctx.translate(ROOM, ROOM);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
}
function inside(ctx, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, r);
  ctx.clip();
}
const dot = (ctx, x, y, r, fill) => {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
};

/* ----- Christmas: a string of lights round the edge, snow behind ----- */
function drawLights(ctx, { w, h, r, color, t, n }) {
  const { length, at } = edge(w, h, r);
  begin(ctx, w, h);

  ctx.save();
  inside(ctx, w, h, r);
  const flakes = Math.min(70, Math.round((w * h * n) / 3200));
  for (let i = 0; i < flakes; i++) {
    const size = 0.8 + hash(i) * 1.7;
    const y = ((hash(i + 50) + (t * (9 + size * 7)) / (h + 10)) % 1) * (h + 10) - 5;
    const x = hash(i + 90) * w + Math.sin(t * 0.7 + i * 1.9) * 7;
    dot(ctx, x, y, size, `rgba(255, 255, 255, ${0.2 + hash(i + 7) * 0.3})`);
  }
  ctx.restore();

  const bulbs = Math.max(12, Math.round(length / 25));
  const gap = length / bulbs;
  // The wire sags a little into the card between bulbs.
  ctx.beginPath();
  for (let i = 0; i <= bulbs * 6; i++) {
    const [x, y, ox, oy] = at((i / 6) * gap);
    const sag = Math.sin(((i % 6) / 6) * Math.PI) * 3.5;
    ctx[i ? "lineTo" : "moveTo"](x - ox * sag, y - oy * sag);
  }
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = "#2f7a55";
  ctx.stroke();

  const colors = [color, "255, 200, 87", "74, 201, 126", "92, 170, 255"];
  for (let i = 0; i < bulbs; i++) {
    const [x, y, ox, oy] = at(i * gap);
    const c = colors[i % 4];
    // One colour after the other, each bulb a little out of step.
    const lit = 0.35 + 0.65 * Math.max(0, Math.sin(t * 1.7 * n - (i % 4) * (TAU / 4) + hash(i) * 0.9)) ** 0.7;
    dot(ctx, x, y, 11, `rgba(${c}, ${0.1 * lit})`);
    dot(ctx, x, y, 7, `rgba(${c}, ${0.22 * lit})`);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.atan2(oy, ox));
    ctx.fillStyle = "#1d5139";
    ctx.fillRect(-3.4, -1.7, 2.6, 3.4);
    ctx.beginPath();
    ctx.ellipse(1.8, 0, 4.2, 2.9, 0, 0, TAU);
    ctx.fillStyle = `rgba(${c}, ${0.5 + 0.5 * lit})`;
    ctx.fill();
    ctx.restore();
    dot(ctx, x + ox * 2 - 0.8, y + oy * 2 - 0.9, 1.1, `rgba(255, 255, 255, ${0.8 * lit})`);
  }
  ctx.restore();
}

/* ----- New Year: a sparkler burning round the edge, fireworks behind ----- */
const GOLD = "255, 206, 102";
const PALE = "255, 246, 220";
function drawSparkler(ctx, { w, h, r, color, t, n }) {
  const { length, at } = edge(w, h, r);
  begin(ctx, w, h);

  ctx.save();
  inside(ctx, w, h, r);
  const shells = Math.round(2 + n);
  const every = 3.2;
  const reach = Math.min(95, h * 0.55);
  for (let k = 0; k < shells; k++) {
    const turn = t / every + k / shells;
    const shot = Math.floor(turn);
    const age = turn - shot;
    const seed = shot * 7.3 + k * 31;
    const x = w * (0.1 + hash(seed) * 0.8);
    const y = h * (0.18 + hash(seed + 1) * 0.4);
    const c = [GOLD, "150, 190, 255", color, "255, 150, 170"][Math.floor(hash(seed + 2) * 4)];
    if (age < 0.22) {
      const up = age / 0.22;
      const top = h - (h - y) * up;
      const trail = ctx.createLinearGradient(0, top, 0, top + 26);
      trail.addColorStop(0, `rgba(${PALE}, 0.7)`);
      trail.addColorStop(1, `rgba(${GOLD}, 0)`);
      ctx.strokeStyle = trail;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.lineTo(x, top + 26);
      ctx.stroke();
      continue;
    }
    const out = (age - 0.22) / 0.78;
    const far = 1 - (1 - out) ** 3;
    const fade = (1 - out) ** 1.3;
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * TAU + hash(seed + i) * 0.2;
      const d = reach * far * (0.55 + hash(seed + i * 3) * 0.45);
      const fall = out * out * 22;
      ctx.strokeStyle = `rgba(${i % 4 ? c : PALE}, ${0.9 * fade})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * d * 0.8, y + Math.sin(a) * d * 0.8 + fall * 0.7);
      ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d + fall);
      ctx.stroke();
    }
  }
  ctx.restore();

  ctx.globalCompositeOperation = "lighter";
  const speed = 80 + 70 * n;
  const head = t * speed;
  // The fuse, still glowing where the sparkler has just been.
  const parts = 44;
  const tail = length * 0.6;
  for (let i = 0; i < parts; i++) {
    const left = 1 - i / parts;
    ctx.beginPath();
    for (let j = 0; j <= 4; j++) {
      const [x, y] = at(head - ((i + j / 4) / parts) * tail);
      ctx[j ? "lineTo" : "moveTo"](x, y);
    }
    ctx.lineWidth = 1 + 2 * left;
    ctx.strokeStyle = `rgba(${GOLD}, ${0.12 + 0.75 * left * left})`;
    ctx.stroke();
  }
  // Glitter left on the way.
  for (let i = 0; i < 46 * n; i++) {
    const back = hash(i * 3) * tail;
    const [x, y, ox, oy] = at(head - back);
    const blink = Math.max(0, Math.sin(t * 9 + i * 2.4)) * (1 - back / tail);
    const off = (hash(i * 5) * 2 - 1) * 6;
    dot(ctx, x + ox * off, y + oy * off, 0.6 + hash(i) * 0.9, `rgba(${PALE}, ${blink})`);
  }
  // Embers thrown from the tip, falling.
  for (let i = 0; i < 40 * n; i++) {
    const age = (t * 1.3 + hash(i * 11)) % 1;
    const [x, y] = at(head - (age / 1.3) * speed);
    const round = Math.floor(t * 1.3 + hash(i * 11));
    const a = hash(i + round * 1.7) * TAU;
    const v = 7 + hash(i * 2 + round) * 16;
    dot(ctx, x + Math.cos(a) * v * age, y + Math.sin(a) * v * age + 10 * age * age, 1.3 * (1 - age * 0.5), `rgba(${GOLD}, ${0.9 * (1 - age)})`);
  }
  const [hx, hy] = at(head);
  const tick = Math.floor(t * 24);
  for (let i = 0; i < 22; i++) {
    const a = hash(i + tick * 3.1) * TAU;
    const long = 5 + hash(i * 7 + tick) * 10;
    ctx.beginPath();
    ctx.moveTo(hx + Math.cos(a) * 2, hy + Math.sin(a) * 2);
    ctx.lineTo(hx + Math.cos(a) * long, hy + Math.sin(a) * long);
    ctx.lineWidth = 1;
    ctx.strokeStyle = `rgba(${i % 3 ? GOLD : PALE}, 0.85)`;
    ctx.stroke();
  }
  dot(ctx, hx, hy, 8, `rgba(${GOLD}, 0.35)`);
  dot(ctx, hx, hy, 3, `rgb(${PALE})`);
  ctx.restore();
}

/* ----- Salary: a banknote's engraved edge, coins spinning down ----- */
function drawCoins(ctx, { w, h, r, color, t, n }) {
  const { length, at } = edge(w, h, r);
  begin(ctx, w, h);
  inside(ctx, w, h, r);

  const coins = Math.min(34, Math.max(5, Math.round((w * h * n) / 7500)));
  for (let i = 0; i < coins; i++) {
    const size = 6 + hash(i * 3) * 4.5;
    const v = 20 + size * 2.6;
    // Evenly spread across, in a mixed order.
    const x = (((i + 1) * 0.618) % 1) * w;
    const y = ((hash(i + 20) + (t * v) / (h + 40)) % 1) * (h + 40) - 20;
    const turn = Math.cos(t * (1.6 + hash(i + 8)) + i);
    const flat = Math.max(0.12, Math.abs(turn));
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((hash(i + 60) - 0.5) * 0.7);
    ctx.globalAlpha = 0.42;
    // The rim, then the face a touch to the side: the coin's thickness.
    ctx.fillStyle = "#b07a14";
    ctx.beginPath();
    ctx.ellipse(turn > 0 ? -1.3 : 1.3, 0, size * flat, size, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = turn > 0 ? "#f0c04a" : "#e2ae38";
    ctx.beginPath();
    ctx.ellipse(0, 0, size * flat, size, 0, 0, TAU);
    ctx.fill();
    if (flat > 0.3) {
      ctx.strokeStyle = "#b07a14";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.ellipse(0, 0, size * flat * 0.7, size * 0.7, 0, 0, TAU);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.34);
      ctx.lineTo(0, size * 0.34);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Fine waves woven round the edge, drifting slowly.
  const waves = Math.round(length / 22);
  const steps = waves * 10;
  for (let k = 0; k < 4; k++) {
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const [x, y, ox, oy] = at((i / steps) * length);
      const off = 5.5 + Math.sin((i / steps) * waves * TAU + (k * TAU) / 4 + t * 0.5) * 3.4;
      ctx[i ? "lineTo" : "moveTo"](x - ox * off, y - oy * off);
    }
    ctx.lineWidth = 0.8;
    ctx.strokeStyle = `rgba(${color}, ${k % 2 ? 0.55 : 0.8})`;
    ctx.stroke();
  }
  // A glint that runs along the engraving.
  const glint = t * 90;
  for (let i = 0; i < 18; i++) {
    const [x, y, ox, oy] = at(glint - i * 3);
    dot(ctx, x - ox * 5.5, y - oy * 5.5, 2.4, `rgba(240, 192, 74, ${0.55 * (1 - i / 18)})`);
  }
  ctx.restore();
}

const HOW_MUCH = { calm: 0.6, normal: 1, lively: 1.6 };
const BOLTS = { calm: { strands: 1, every: 3.4 }, normal: { strands: 2, every: 2.2 }, lively: { strands: 3, every: 1.4 } };
const DRAW = { lights: drawLights, sparkler: drawSparkler, coins: drawCoins };

export const isScene = (animation) => animation === "lightning" || Object.hasOwn(DRAW, animation);
export function drawScene(ctx, animation, amount, box) {
  if (animation === "lightning") return drawLightning(ctx, { ...box, ...BOLTS[amount] });
  const r = Math.max(1, Math.min(box.r, box.w / 2, box.h / 2));
  DRAW[animation](ctx, { ...box, r, n: HOW_MUCH[amount] });
}
