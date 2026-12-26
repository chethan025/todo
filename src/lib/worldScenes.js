// Three more scenes behind event cards: a ride through the desert, a haunted
// night, and the end and beginning of worlds. Same terms as lib/edgeScenes.js.
import { hash } from "./lightning";
import { TAU, begin, dot, fall, inside, shape } from "./sceneTools";

const smooth = (k) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };
const mix = (a, b, k) => a + (b - a) * k;
function oval(ctx, x, y, rx, ry, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.fill();
}
// A filled ridge along the bottom; `top(x)` is its height above the bottom.
function ridge(ctx, w, h, top, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= w + 5; x += 5) ctx.lineTo(x, h - top(x));
  ctx.lineTo(w, h);
  ctx.fill();
}

/* ----- Dune: riding the worm ----- */
// The dunes slide past; the worm and its rider keep their place.
function rider(ctx, x, foot, tall, t) {
  const ink = "#2a1006";
  const p = (a, b) => [x + a * tall, foot - b * tall];
  // A cloak torn back by the wind.
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.moveTo(...p(0.08, 0.8));
  const wave = (k) => 0.05 * Math.sin(t * 9 - k * 5);
  ctx.quadraticCurveTo(...p(-0.3, 0.86 + wave(1)), ...p(-0.86, 0.62 + wave(2)));
  ctx.lineTo(...p(-0.7, 0.5 + wave(2.4)));
  ctx.lineTo(...p(-0.82, 0.36 + wave(3)));
  ctx.quadraticCurveTo(...p(-0.35, 0.34 + wave(1.5)), ...p(-0.06, 0.24));
  ctx.fill();
  // Legs braced, body leaning into the ropes, hood.
  shape(ctx, [p(-0.12, 0.42), p(-0.24, 0), p(-0.12, 0), p(0.01, 0.34), p(0.12, 0), p(0.24, 0), p(0.12, 0.44)], ink);
  shape(ctx, [p(-0.13, 0.4), p(-0.1, 0.8), p(0.1, 0.83), p(0.14, 0.4)], ink);
  dot(ctx, x + tall * 0.03, foot - tall * 0.92, tall * 0.105, ink);
  shape(ctx, [p(-0.1, 0.94), p(-0.12, 0.78), p(0.12, 0.8), p(0.06, 0.9)], ink);
  ctx.strokeStyle = ink;
  ctx.lineWidth = tall * 0.075;
  ctx.beginPath(); ctx.moveTo(...p(0.04, 0.74)); ctx.lineTo(...p(0.24, 0.6)); ctx.lineTo(...p(0.4, 0.66)); ctx.stroke();
  return p(0.4, 0.66);
}
function dust(ctx, x, y, u, t, count, far, seed) {
  for (let i = 0; i < count; i++) {
    const age = (t * (0.35 + hash(i + seed) * 0.3) + hash(i * 3 + seed)) % 1;
    const px = x + (hash(i * 5 + seed) - 0.5) * u * 0.4 - age * far * u;
    const py = y - Math.sin(age * 2.4) * u * (0.14 + hash(i * 7 + seed) * 0.42);
    const size = u * (0.1 + age * 0.34), color = i % 2 ? "196, 118, 54" : "238, 180, 108";
    const puff = ctx.createRadialGradient(px, py, 0, px, py, size);
    puff.addColorStop(0, `rgba(${color}, ${0.8 * (1 - age) * Math.min(1, age * 8)})`);
    puff.addColorStop(1, `rgba(${color}, 0)`);
    ctx.fillStyle = puff;
    ctx.fillRect(px - size, py - size, size * 2, size * 2);
  }
}
export function drawSandworm(ctx, { w, h, r, band, t, n }) {
  begin(ctx, w, h);
  inside(ctx, w, h, r);
  const u = band;
  const s = u * Math.min(1, w / (u * 3.5));
  const cx = w - s * 1.55;

  // The sun behind the rider, and two moons in the day sky.
  const sun = Math.min(u * 0.72, h * 0.34), sy = h - u * 0.62;
  for (let k = 4; k > 0; k--) dot(ctx, cx, sy, sun * (1 + k * 0.22 + 0.02 * Math.sin(t + k)), "rgba(255, 246, 214, 0.22)");
  dot(ctx, cx, sy, sun, "#fff3cf");
  for (const [mx, my, size] of [[0.76, 0.13, 7], [0.825, 0.08, 4]]) {
    dot(ctx, w * mx, h * my + 6, size, "rgba(196, 120, 66, 0.42)");
    dot(ctx, w * mx - size * 0.3, h * my + 6 - size * 0.25, size * 0.72, "rgba(255, 226, 178, 0.45)");
  }

  const run = t * u;
  const far = (x) => u * (0.36 + 0.09 * Math.sin((x + run * 0.12) / (u * 1.5) + 1) + 0.04 * Math.sin((x + run * 0.12) / (u * 0.6)));
  const middle = (x) => u * (0.2 + 0.08 * Math.sin((x + run * 0.5) / (u * 1.2) + 3.4));
  const near = (x) => u * (0.1 + 0.05 * Math.sin((x + run * 1.1) / (u * 0.9)));
  ridge(ctx, w, h, far, "#e09a52");
  ridge(ctx, w, h, middle, "#cd7a37");

  // The worm: tail under the sand, back rolling, head up and mouth open.
  const at = (k) => [
    cx + (k - 0.62) * s * 3.1,
    h - s * (mix(-0.12, 0.27, smooth(k / 0.34)) + 0.035 * Math.sin(k * 9 - t * 3.2) + 0.2 * smooth((k - 0.72) / 0.28)),
  ];
  const thick = (k) => s * mix(0.13, 0.225, smooth(k / 0.6));
  const rings = 46;
  dust(ctx, cx - s * 1.0, h - s * 0.1, s, t, 30, 1.9, 1);
  for (let i = 0; i <= rings; i++) {
    const k = i / rings, [px, py] = at(k), size = thick(k);
    dot(ctx, px, py, size + 1, "#5f2b0f");
    dot(ctx, px, py, size, i % 2 ? "#a7622f" : "#8f4f24");
    dot(ctx, px - size * 0.1, py - size * 0.42, size * 0.5, "rgba(255, 210, 150, 0.12)");
  }
  const [mx, my] = at(1), [ax, ay] = at(0.94);
  const wide = thick(1) * (1.08 + 0.05 * Math.sin(t * 2.6));
  ctx.save();
  ctx.translate(mx, my);
  ctx.rotate(Math.atan2(my - ay, mx - ax));
  oval(ctx, 0, 0, wide * 0.6, wide, "#6d3312");
  oval(ctx, wide * 0.05, 0, wide * 0.5, wide * 0.84, "#2b0c04");
  for (const [ring, count] of [[0.82, 18], [0.55, 12]]) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU + t * 0.12;
      const p = (d, off) => [wide * 0.05 + Math.cos(a + off) * wide * d * 0.6, Math.sin(a + off) * wide * d];
      shape(ctx, [p(ring, -0.11), p(ring, 0.11), p(ring - 0.27, 0)], "#ffeccb");
    }
  }
  ctx.restore();

  // The rider on its back, ropes to the hooks under its rings.
  const [bx, by] = at(0.66);
  const hands = rider(ctx, bx, by - thick(0.66) * 0.94, s * 0.4, t);
  ctx.strokeStyle = "#2a1006";
  ctx.lineWidth = Math.max(0.9, s * 0.013);
  for (const k of [0.84, 0.89]) {
    const [hx, hy] = at(k), top = hy - thick(k) * 0.9;
    ctx.beginPath();
    ctx.moveTo(...hands);
    ctx.quadraticCurveTo((hands[0] + hx) / 2, (hands[1] + top) / 2 + s * 0.03 * Math.sin(t * 7 + k * 9), hx, top);
    ctx.stroke();
    dot(ctx, hx, top, s * 0.018, "#2a1006");
  }

  // Sand bursting where it ploughs through, and the wake it leaves.
  dust(ctx, cx + s * 1.15, h - s * 0.12, s, t, 22, 1.5, 40);
  ridge(ctx, w, h, near, "#b05d25");
  dust(ctx, cx + s * 0.5, h - s * 0.05, s, t, 26, 2.4, 90);
  for (let i = 0; i < 34; i++) {
    const age = (t * 1.1 + hash(i)) % 1;
    dot(ctx, cx + s * (1.1 - hash(i + 9) * 1.9 - age * 0.8), h - s * (0.08 + Math.sin(age * Math.PI) * (0.1 + hash(i + 5) * 0.32)), s * (0.008 + hash(i + 2) * 0.014), `rgba(122, 58, 20, ${0.8 * (1 - age)})`);
  }

  // Sand on the wind, spice glinting in it.
  const grains = Math.min(80, Math.round((w * h * n) / 2600));
  for (let i = 0; i < grains; i++) {
    const x = w + 20 - ((hash(i + 11) * w + t * (50 + hash(i) * 70)) % (w + 40));
    const y = h * (0.12 + hash(i + 23) * 0.86) + Math.sin(t * 0.8 + i) * 5;
    if (i % 5) {
      ctx.strokeStyle = `rgba(176, 93, 37, ${0.12 + hash(i + 2) * 0.16})`;
      ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 6 + hash(i) * 12, y - 1); ctx.stroke();
    } else dot(ctx, x, y, 1.1, `rgba(226, 96, 14, ${0.35 + 0.4 * Math.abs(Math.sin(t * 2 + i))})`);
  }
  ctx.restore();
}

/* ----- Halloween: something is out there ----- */
const NIGHT = "#0b080f";
function eyes(ctx, x, y, size, t, seed) {
  // Open for a while, a blink, then gone.
  const turn = (t / (5 + hash(seed) * 4) + hash(seed + 1)) % 1;
  const open = smooth(turn / 0.06) * (1 - smooth((turn - 0.7) / 0.06)) * (Math.abs(turn - 0.4) < 0.018 ? 0.1 : 1);
  if (open < 0.02) return;
  for (const s of [-1, 1]) {
    dot(ctx, x + s * size, y, size * 1.1, `rgba(255, 40, 20, ${0.16 * open})`);
    shape(ctx, [[x + s * size * 0.45, y + size * 0.22 * open], [x + s * size * 1.5, y - size * 0.6 * open], [x + s * size * 1.25, y + size * 0.36 * open]], `rgba(255, 74, 40, ${open})`);
  }
}
function wraith(ctx, x, foot, tall, t) {
  const sway = Math.sin(t * 0.9) * tall * 0.03;
  const p = (a, b, k = 1) => [x + a * tall + sway * k, foot - b * tall];
  for (const [grow, fill] of [[0.05, "rgba(170, 176, 190, 0.16)"], [0, NIGHT]]) {
    const g = grow;
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(...p(0.02, 1 + g, 2));
    ctx.quadraticCurveTo(...p(0.17 + g, 0.95 + g, 2), ...p(0.15 + g, 0.72));
    ctx.quadraticCurveTo(...p(0.27 + g, 0.5), ...p(0.25 + g, 0.06));
    // A hem in rags.
    for (let i = 0; i <= 10; i++) ctx.lineTo(...p(0.25 - i * 0.05, (i % 2 ? 0.14 : -0.02) + 0.03 * Math.sin(t * 3 + i * 2), 0));
    ctx.quadraticCurveTo(...p(-0.27 - g, 0.5), ...p(-0.15 - g, 0.72));
    ctx.quadraticCurveTo(...p(-0.17 - g, 0.95 + g, 2), ...p(0.02, 1 + g, 2));
    ctx.fill();
  }
  // Arms held out, long fingers.
  ctx.strokeStyle = NIGHT;
  for (const s of [-1, 1]) {
    const reach = 0.05 * Math.sin(t * 1.2 + s);
    ctx.lineWidth = tall * 0.055;
    ctx.beginPath(); ctx.moveTo(...p(s * 0.12, 0.66)); ctx.quadraticCurveTo(...p(s * 0.3, 0.62), ...p(s * 0.4, 0.46 + reach)); ctx.stroke();
    ctx.lineWidth = Math.max(0.8, tall * 0.014);
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(...p(s * 0.39, 0.47 + reach)); ctx.lineTo(...p(s * (0.38 + i * 0.035), 0.3 + reach + i * 0.02)); ctx.stroke(); }
  }
  // Under the hood: nothing but this.
  oval(ctx, x + sway * 2 + tall * 0.01, foot - tall * 0.84, tall * 0.085, tall * 0.1, "#000000");
  const lit = 0.75 + 0.25 * Math.sin(t * 6);
  for (const s of [-1, 1]) {
    dot(ctx, x + sway * 2 + tall * (0.01 + s * 0.035), foot - tall * 0.86, tall * 0.04, `rgba(255, 50, 24, ${0.3 * lit})`);
    dot(ctx, x + sway * 2 + tall * (0.01 + s * 0.035), foot - tall * 0.86, tall * 0.015, `rgba(255, 110, 70, ${lit})`);
  }
}
function hand(ctx, x, foot, size, t, seed) {
  const up = smooth(0.5 + 0.75 * Math.sin(t * 0.5 + seed));
  if (up < 0.03) return;
  const y = foot - size * up;
  ctx.strokeStyle = "#8f9a86";
  ctx.lineWidth = size * 0.2;
  ctx.beginPath(); ctx.moveTo(x, foot + 2); ctx.lineTo(x, y); ctx.stroke();
  dot(ctx, x, y, size * 0.17, "#8f9a86");
  ctx.lineWidth = Math.max(0.9, size * 0.085);
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i - 2) * 0.42, bend = 0.35 * Math.sin(t * 2.4 + i + seed);
    const kx = x + Math.cos(a) * size * 0.3, ky = y + Math.sin(a) * size * 0.3;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(kx, ky); ctx.lineTo(kx + Math.cos(a + bend) * size * 0.24, ky + Math.sin(a + bend) * size * 0.24); ctx.stroke();
  }
}
function lantern(ctx, x, foot, size, t) {
  const y = foot - size * 0.42;
  for (const [dx, rx, fill] of [[-0.3, 0.25, "#5a2408"], [0.3, 0.25, "#5a2408"], [-0.14, 0.25, "#74300b"], [0.14, 0.25, "#74300b"], [0, 0.18, "#873a0e"]]) oval(ctx, x + dx * size, y, rx * size, size * 0.42, fill);
  ctx.fillStyle = "#2c2a18";
  ctx.fillRect(x - size * 0.05, y - size * 0.58, size * 0.1, size * 0.2);
  const lit = 0.7 + 0.3 * Math.sin(t * 11 + x) * Math.sin(t * 6.1 + x);
  dot(ctx, x, y, size, `rgba(255, 110, 20, ${0.16 * lit})`);
  const p = (a, b) => [x + a * size, y + b * size];
  const glow = `rgba(255, ${Math.round(120 + 70 * lit)}, 40, ${0.6 + 0.4 * lit})`;
  for (const s of [-1, 1]) shape(ctx, [p(s * 0.06, 0), p(s * 0.34, -0.22), p(s * 0.28, 0.02)], glow);
  // A grin full of teeth.
  const top = [], low = [];
  for (let i = 0; i <= 10; i++) {
    const a = -0.38 + i * 0.076, curve = 0.1 * (1 - (a / 0.38) ** 2);
    top.push(p(a, 0.05 + curve + (i % 2 ? 0.07 : 0)));
    low.unshift(p(a, 0.08 + curve * 2.3 - (i % 2 ? 0 : 0.05)));
  }
  shape(ctx, [...top, ...low], glow);
}
function manor(ctx, x, foot, u, t) {
  const p = (a, b) => [x + a * u, foot - b * u];
  // Everything leans.
  shape(ctx, [p(-0.4, 0), p(-0.36, 0.48), p(0.34, 0.52), p(0.38, 0)], NIGHT);
  shape(ctx, [p(-0.47, 0.44), p(-0.08, 0.78), p(0.42, 0.48)], NIGHT);
  shape(ctx, [p(0.12, 0), p(0.17, 0.8), p(0.41, 0.83), p(0.42, 0)], NIGHT);
  shape(ctx, [p(0.08, 0.76), p(0.35, 1.2), p(0.49, 0.8)], NIGHT);
  shape(ctx, [p(-0.31, 0.5), p(-0.33, 0.84), p(-0.21, 0.86), p(-0.2, 0.56)], NIGHT);
  const pane = (a, b, wide, tall, i) => {
    const lit = hash(Math.floor(t * 5) + i * 17) > 0.2 ? 0.95 : 0.25;
    ctx.fillStyle = `rgba(214, 60, 24, ${lit})`;
    ctx.beginPath(); ctx.roundRect(x + a * u, foot - (b + tall) * u, wide * u, tall * u, [wide * u * 0.5, wide * u * 0.5, 0, 0]); ctx.fill();
  };
  pane(-0.29, 0.22, 0.13, 0.19, 1); pane(-0.12, 0.5, 0.1, 0.13, 2); pane(0.21, 0.22, 0.12, 0.18, 4); pane(0.24, 0.55, 0.12, 0.19, 9);
  // Someone at the tower window, coming and going.
  const there = smooth(0.5 + Math.sin(t * 0.45) * 1.2);
  ctx.globalAlpha = there;
  dot(ctx, x + u * 0.3, foot - u * 0.665, u * 0.027, NIGHT);
  shape(ctx, [p(0.255, 0.55), p(0.275, 0.64), p(0.325, 0.64), p(0.345, 0.55)], NIGHT);
  ctx.globalAlpha = 1;
}
function deadTree(ctx, x, foot, tall, lean, t) {
  ctx.strokeStyle = NIGHT;
  const limb = (px, py, a, long, wide) => {
    if (long < tall * 0.075) return;
    const qx = px + Math.cos(a) * long, qy = py + Math.sin(a) * long;
    ctx.lineWidth = wide;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(qx, qy); ctx.stroke();
    const creak = 0.03 * Math.sin(t * 0.8 + qx);
    limb(qx, qy, a - 0.62 + creak, long * 0.64, wide * 0.6);
    limb(qx, qy, a + 0.45 + creak, long * 0.72, wide * 0.62);
  };
  limb(x, foot, -Math.PI / 2 + lean, tall * 0.38, tall * 0.09);
}
function crow(ctx, x, y, size, flap) {
  ctx.strokeStyle = NIGHT;
  ctx.lineWidth = size * 0.2;
  ctx.beginPath();
  ctx.moveTo(x - size, y - size * 0.5 * flap);
  ctx.quadraticCurveTo(x - size * 0.4, y - size * 0.4, x, y);
  ctx.quadraticCurveTo(x + size * 0.4, y - size * 0.4, x + size, y - size * 0.5 * flap);
  ctx.stroke();
}
export function drawHaunted(ctx, { w, h, r, band, t, n }) {
  begin(ctx, w, h);
  inside(ctx, w, h, r);
  const u = band;
  const mx = w * 0.76, my = h - u * 0.56, moon = u * 0.45;

  // A sick moon. Look long enough and it looks back.
  for (let k = 3; k > 0; k--) dot(ctx, mx, my, moon * (1 + k * 0.2), "rgba(196, 205, 170, 0.09)");
  dot(ctx, mx, my, moon, "#c3c9a6");
  for (const [a, b, size] of [[-0.62, 0.3, 0.13], [0.6, -0.42, 0.11], [0.1, -0.76, 0.1], [0.66, 0.24, 0.09]]) dot(ctx, mx + a * moon, my + b * moon, moon * size, "rgba(110, 116, 84, 0.45)");
  const face = 0.24 + 0.62 * smooth(0.5 + 0.9 * Math.sin(t * 0.55));
  const socket = `rgba(38, 36, 26, ${face})`;
  oval(ctx, mx - moon * 0.33, my - moon * 0.24, moon * 0.21, moon * 0.25, socket);
  oval(ctx, mx + moon * 0.29, my - moon * 0.24, moon * 0.21, moon * 0.25, socket);
  shape(ctx, [[mx - moon * 0.02, my], [mx - moon * 0.11, my + moon * 0.17], [mx + moon * 0.07, my + moon * 0.17]], socket);

  // Clouds across it.
  for (let i = 0; i < 4; i++) {
    const x = ((hash(i * 9) * w * 1.5 + t * (5 + i)) % (w * 1.5)) - w * 0.25;
    oval(ctx, x, my - moon * (0.75 - i * 0.42), w * 0.2, u * 0.055, "rgba(24, 18, 30, 0.55)");
  }
  for (let i = 0; i < Math.round(5 * n); i++) {
    const x = w * 1.1 - ((hash(i * 7) * w + t * (14 + hash(i) * 12)) % (w * 0.75));
    crow(ctx, x, my - moon * (0.2 + hash(i * 3) * 0.9) + Math.sin(t + i) * 4, u * (0.07 + hash(i + 2) * 0.05), Math.sin(t * 7 + i * 2));
  }

  const ground = (x) => u * (0.17 + 0.05 * Math.sin(x / (u * 1.3) + 2));
  ridge(ctx, w, h, (x) => u * (0.31 + 0.07 * Math.sin(x / (u * 1.1))), "#1d1624");
  manor(ctx, Math.min(mx + u * 0.62, w - u * 0.42), h - u * 0.13, u * 0.74, t);
  deadTree(ctx, mx - u * 0.68, h - u * 0.13, u * 0.85, 0.14, t);
  deadTree(ctx, u * 0.3, h - u * 0.13, u * 0.9, 0.2, t);

  // The one that walks: out of the fog, closer, and away again.
  const walk = (t / 19) % 1;
  const near = smooth(walk / 0.5) * (1 - smooth((walk - 0.86) / 0.14));
  ctx.globalAlpha = 0.25 + 0.75 * near;
  wraith(ctx, mix(w * 0.55, w * 0.44, near), h - u * mix(0.2, 0.05, near), u * mix(0.5, 0.88, near), t);
  ctx.globalAlpha = 1;
  ridge(ctx, w, h, ground, NIGHT);

  // Graves, crooked, and what is in them.
  for (const [k, size, lean] of [[0.24, 0.3, -0.12], [0.33, 0.24, 0.16], [0.565, 0.27, 0.1]]) {
    const x = w * k, y = h - ground(x) + u * 0.03, a = u * size;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(lean);
    ctx.fillStyle = "#3c3644";
    ctx.beginPath(); ctx.roundRect(-a * 0.38, -a, a * 0.76, a * 1.1, [a * 0.38, a * 0.38, 0, 0]); ctx.fill();
    ctx.strokeStyle = "#1b1622";
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(a * 0.1, -a); ctx.lineTo(-a * 0.04, -a * 0.72); ctx.lineTo(a * 0.08, -a * 0.52); ctx.stroke();
    ctx.restore();
    hand(ctx, x + a * 0.75, y + u * 0.02, u * 0.24, t, k * 20);
  }
  lantern(ctx, u * 0.82, h - u * 0.03, u * 0.36, t);
  lantern(ctx, w - u * 0.26, h - u * 0.03, u * 0.3, t + 7);

  // Eyes in the dark.
  const pairs = Math.round(5 * n);
  for (let i = 0; i < pairs; i++) eyes(ctx, w * (0.06 + 0.62 * hash(i * 13 + 4)), h - u * (0.1 + 0.42 * hash(i * 5 + 1)), u * (0.03 + hash(i) * 0.016), t, i * 3);

  // Fog, low and thick.
  for (let i = 0; i < 9; i++) {
    const x = ((hash(i * 4) * w * 1.6 + t * (6 + i)) % (w * 1.6)) - w * 0.3;
    oval(ctx, x, h - u * (0.03 + (i % 3) * 0.09), w * 0.2, u * 0.085, "rgba(158, 164, 176, 0.075)");
  }

  // Blood down from the top edge.
  ctx.fillStyle = "#8e0f14";
  ctx.beginPath();
  ctx.moveTo(0, -1);
  ctx.lineTo(0, 3);
  const drips = Math.max(9, Math.round(w / 26)), gap = w / drips;
  for (let i = 0; i < drips; i++) {
    const x = (i + 0.5) * gap, half = 1.6 + hash(i * 3) * 1.6;
    const most = x > w * 0.62 ? 21 : 9;
    const long = 4 + most * hash(i * 7 + 1) * (0.72 + 0.28 * Math.sin(t * 0.35 + i * 2));
    ctx.quadraticCurveTo(x - half, 2, x - half, long);
    ctx.arc(x, long, half, Math.PI, 0, true);
    ctx.quadraticCurveTo(x + half, 2, (i + 1) * gap, 3);
  }
  ctx.lineTo(w, -1);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    const age = (t * 0.22 + i / 3) % 1;
    const k = Math.floor(hash(i * 19 + 3) * drips * 0.36 + drips * 0.63);
    dot(ctx, (k + 0.5) * gap, 8 + age * age * h, 1.5, `rgba(158, 18, 24, ${1 - age})`);
  }
  ctx.restore();
}

/* ----- Secret Wars: how the worlds end, and the one made of them ----- */
// Told in 26 seconds. Incursion: two Earths meet under a red sky. White: that
// is all that is left. The Beyonders, in it. Then the pieces, drawn together
// into Battleworld.
const LANDS = [[0.2, -0.35, 0.42, 0.3], [0.9, 0.3, 0.3, 0.42], [2.1, -0.2, 0.5, 0.34], [2.9, 0.42, 0.34, 0.24], [3.9, -0.45, 0.4, 0.22], [4.6, 0.15, 0.36, 0.44], [5.6, 0.5, 0.3, 0.2]];
function earth(ctx, x, y, size, turn, sea, land, glow, light) {
  dot(ctx, x, y, size * 1.13, `rgba(${glow}, 0.16)`);
  dot(ctx, x, y, size * 1.06, `rgba(${glow}, 0.3)`);
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, size, 0, TAU); ctx.clip();
  ctx.fillStyle = sea;
  ctx.fillRect(x - size, y - size, size * 2, size * 2);
  for (const [lon, lat, wide, tall] of LANDS) {
    for (const [dl, dy, k] of [[0, 0, 1], [0.24, 0.12, 0.7], [-0.2, 0.16, 0.6]]) {
      const a = lon + dl + turn, face = Math.cos(a);
      if (face > 0.02) oval(ctx, x + Math.sin(a) * size, y + (lat + dy) * size, wide * k * size * face, tall * k * size, land);
    }
  }
  for (let i = 0; i < 5; i++) {
    const a = i * 1.35 + turn * 1.3, face = Math.cos(a);
    if (face > 0.02) oval(ctx, x + Math.sin(a) * size, y + (hash(i) - 0.5) * 1.4 * size, size * 0.42 * face, size * 0.05, "rgba(255, 255, 255, 0.5)");
  }
  // Night on the side turned from the other.
  const shade = ctx.createRadialGradient(x + light * size * 0.6, y - size * 0.25, size * 0.2, x + light * size * 0.3, y, size * 1.5);
  shade.addColorStop(0, "rgba(20, 0, 10, 0)");
  shade.addColorStop(1, "rgba(20, 0, 10, 0.92)");
  ctx.fillStyle = shade;
  ctx.fillRect(x - size, y - size, size * 2, size * 2);
  ctx.restore();
}
// No face, only light in the shape of someone.
function beyonder(ctx, x, foot, tall, t, alpha) {
  if (alpha < 0.01) return;
  const sway = Math.sin(t * 0.7 + x) * tall * 0.012;
  const body = (g, fill) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(x + sway, foot - tall * 0.9, tall * 0.055 + g, tall * 0.085 + g, 0, 0, TAU);
    ctx.moveTo(x + sway - tall * 0.03 - g, foot - tall * 0.82);
    ctx.quadraticCurveTo(x + sway - tall * 0.16 - g, foot - tall * 0.79 - g, x - tall * 0.13 - g, foot - tall * 0.5);
    ctx.lineTo(x - tall * 0.1 - g, foot);
    ctx.lineTo(x + tall * 0.1 + g, foot);
    ctx.lineTo(x + tall * 0.13 + g, foot - tall * 0.5);
    ctx.quadraticCurveTo(x + sway + tall * 0.16 + g, foot - tall * 0.79 - g, x + sway + tall * 0.03 + g, foot - tall * 0.82);
    ctx.fill();
  };
  ctx.save();
  ctx.globalAlpha = alpha;
  body(tall * 0.09, "rgba(255, 255, 255, 0.12)");
  body(tall * 0.045, "rgba(255, 255, 255, 0.25)");
  const light = ctx.createLinearGradient(0, foot - tall, 0, foot);
  light.addColorStop(0, "#ffffff");
  light.addColorStop(0.55, "rgba(255, 246, 236, 0.9)");
  light.addColorStop(1, "rgba(255, 236, 220, 0)");
  body(0, light);
  ctx.restore();
}
// Battleworld's realms, cut from the worlds that ended.
const REALMS = ["#3f7a4a", "#2c6596", "#c79a55", "#a63d20", "#2c6596", "#cfe0e6", "#4c7f45", "#444a78", "#8a6248", "#2c6596", "#6f5686", "#6d8440"];
const CELLS = (() => {
  const cells = [];
  const at = (ring, i, count, off) => {
    const a = ((i + off + (hash(ring * 40 + i) - 0.5) * 0.35) / count) * TAU;
    const d = [0, 0.36, 0.72, 1.02][ring] * (ring < 3 ? 0.74 + hash(ring * 9 + i * 3) * 0.5 : 1);
    return [Math.cos(a) * d, Math.sin(a) * d];
  };
  cells.push(Array.from({ length: 6 }, (_, i) => at(1, i, 6, 0)));
  for (let i = 0; i < 6; i++) cells.push([at(1, i, 6, 0), at(1, (i + 1) % 6, 6, 0), at(2, (i + 1) % 6, 6, 0), at(2, i, 6, 0)]);
  for (let i = 0; i < 6; i++) {
    const a = at(2, i, 6, 0), b = at(2, (i + 1) % 6, 6, 0), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    cells.push([a, c, at(3, i * 2 + 1, 12, 0), at(3, i * 2, 12, 0)], [c, b, at(3, (i * 2 + 2) % 12, 12, 0), at(3, i * 2 + 1, 12, 0)]);
  }
  // Coastlines: every border broken up, the same from both of its sides.
  const coast = (a, b) => {
    const flip = a[0] > b[0] || (a[0] === b[0] && a[1] > b[1]);
    const [p, q] = flip ? [b, a] : [a, b];
    const line = Array.from({ length: 6 }, (_, i) => {
      const k = i / 6, off = i ? (hash(p[0] * 91 + q[1] * 57 + i * 13) - 0.5) * 0.13 : 0;
      return [mix(p[0], q[0], k) - (q[1] - p[1]) * off * 2, mix(p[1], q[1], k) + (q[0] - p[0]) * off * 2];
    });
    return flip ? [a, ...line.slice(1).reverse()] : line;
  };
  return cells.map((cell) => cell.flatMap((a, i) => coast(a, cell[(i + 1) % cell.length])));
})();
function battleworld(ctx, x, y, size, whole, t) {
  const glow = smooth((whole - 0.6) / 0.4);
  for (let k = 3; k > 0; k--) dot(ctx, x, y, size * (1 + k * 0.12), `rgba(170, 214, 255, ${0.13 * glow})`);
  CELLS.forEach((cell, i) => {
    const mx = cell.reduce((a, c) => a + c[0], 0) / cell.length, my = cell.reduce((a, c) => a + c[1], 0) / cell.length;
    // Each piece leaves on its own time.
    const home = smooth(whole * 1.7 - hash(i * 3) * 0.7), away = 1 - home;
    const a = hash(i * 7) * TAU + t * 0.1, far = (1.2 + hash(i * 5 + 2) * 2.6) * away;
    const ox = x + (mx + Math.cos(a) * far * 1.7) * size, oy = y + (my + Math.sin(a) * far * 0.34) * size;
    const turn = away * (t * 0.6 * (i % 2 ? 1 : -1) + i), cos = Math.cos(turn), sin = Math.sin(turn), k = size * (1 - away * 0.45);
    const points = cell.map(([px, py]) => [ox + ((px - mx) * cos - (py - my) * sin) * k, oy + ((px - mx) * sin + (py - my) * cos) * k]);
    shape(ctx, points, REALMS[i % REALMS.length]);
    // Molten where it broke, scars once it has set.
    ctx.strokeStyle = glow > 0.5 ? `rgba(40, 22, 24, ${glow * 0.45})` : `rgba(255, 176, 96, ${0.85 - glow})`;
    ctx.lineWidth = Math.max(0.6, size * 0.022);
    ctx.stroke();
    if (REALMS[i % REALMS.length] === "#444a78") for (let j = 0; j < 5; j++) dot(ctx, ox + (hash(j + i) - 0.5) * k * 0.3, oy + (hash(j * 3 + i) - 0.5) * k * 0.24, size * 0.016, "#ffe08a");
    // Rough ground: hills, shallows, dry patches.
    for (let j = 0; j < 7; j++) {
      const da = hash(i * 11 + j) * TAU, dd = hash(i * 3 + j * 5) * 0.15 * k;
      oval(ctx, ox + Math.cos(da) * dd, oy + Math.sin(da) * dd, k * (0.02 + hash(j + i) * 0.045), k * 0.022, j % 2 ? "rgba(255, 240, 210, 0.16)" : "rgba(20, 14, 20, 0.2)");
    }
    if (REALMS[i % REALMS.length] === "#a63d20") dot(ctx, ox, oy, k * 0.07, `rgba(255, 190, 70, ${0.7 + 0.3 * Math.sin(t * 3 + i)})`);
  });
  if (glow > 0.01) {
    ctx.save();
    ctx.globalAlpha = glow;
    ctx.beginPath(); ctx.arc(x, y, size * 1.04, 0, TAU); ctx.clip();
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + t * 0.16, face = Math.cos(a);
      if (face > 0.02) oval(ctx, x + Math.sin(a) * size, y + (hash(i + 20) - 0.5) * 1.6 * size, size * 0.4 * face, size * 0.045, "rgba(255, 255, 255, 0.42)");
    }
    const shade = ctx.createRadialGradient(x - size * 0.4, y - size * 0.45, size * 0.2, x - size * 0.1, y - size * 0.1, size * 1.35);
    shade.addColorStop(0, "rgba(255, 244, 220, 0.3)");
    shade.addColorStop(0.45, "rgba(30, 0, 12, 0)");
    shade.addColorStop(1, "rgba(30, 0, 12, 0.88)");
    ctx.fillStyle = shade;
    ctx.fillRect(x - size * 1.1, y - size * 1.1, size * 2.2, size * 2.2);
    ctx.restore();
    // The sun that was made for it, going round.
    const a = t * 0.5;
    ctx.globalAlpha = glow;
    const px = x + Math.cos(a) * size * 1.75, py = y + Math.sin(a) * size * 0.34;
    if (Math.sin(a) > 0 || Math.abs(Math.cos(a)) > 0.62) { dot(ctx, px, py, size * 0.2, "rgba(255, 190, 80, 0.3)"); dot(ctx, px, py, size * 0.1, "#ffe9ae"); }
    ctx.globalAlpha = 1;
  }
}
export function drawBattleworld(ctx, { w, h, r, band, t, n }) {
  begin(ctx, w, h);
  inside(ctx, w, h, r);
  const u = band;
  const x = w / 2, y = h - u * 0.5, size = u * 0.43;
  const p = (t / 26 + 0.8) % 1;
  const red = 1 - smooth((p - 0.4) / 0.08) + smooth((p - 0.96) / 0.04);

  // Dying stars, and the red sky of an incursion.
  for (let i = 0; i < Math.min(90, (w * h) / 2200); i++) {
    dot(ctx, hash(i * 3) * w, hash(i * 5 + 2) * h, 0.5 + hash(i) * 0.7, `rgba(255, 226, 214, ${0.15 + 0.4 * Math.abs(Math.sin(t * 0.6 + i))})`);
  }
  const sky = ctx.createLinearGradient(0, h - u * 1.7, 0, h);
  sky.addColorStop(0, "rgba(255, 60, 30, 0)");
  sky.addColorStop(1, `rgba(255, 78, 34, ${0.62 * Math.min(1, red)})`);
  ctx.fillStyle = sky;
  ctx.fillRect(0, h - u * 1.7, w, u * 1.7);

  // Two Earths, each in the other's sky.
  if (p < 0.47) {
    const close = Math.min(1, p / 0.42) ** 1.7;
    const apart = mix(w * 0.42, size * 0.86, close);
    const shake = close > 0.8 ? Math.sin(t * 40) * (close - 0.8) * 5 : 0;
    ctx.globalAlpha = smooth(p / 0.05);
    earth(ctx, x - apart, y + shake, size, t * 0.12, "#1f6db0", "#3c8a4c", "120, 190, 255", 1);
    earth(ctx, x + apart, y - shake, size, -t * 0.1 + 2, "#23808c", "#a8763c", "255, 176, 120", -1);
    ctx.globalAlpha = 1;
    // Where they pull at each other.
    const pull = smooth((close - 0.35) / 0.65);
    for (let i = 0; i < 7; i++) {
      const a = (i - 3) * 0.24, bend = Math.sin(t * 6 + i * 2) * u * 0.05;
      const ax = x - apart + Math.cos(a) * size, ay = y + Math.sin(a) * size;
      ctx.strokeStyle = `rgba(255, 220, 180, ${0.75 * pull * hash(Math.floor(t * 9) + i)})`;
      ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(x, y + Math.sin(a) * size * 1.5 + bend, x * 2 - ax, ay); ctx.stroke();
    }
    for (let i = 0; i < 26; i++) {
      const age = (t * 0.4 + hash(i)) % 1, side = i % 2 ? 1 : -1;
      dot(ctx, x + side * mix(Math.max(0, apart - size), 0, age), y + (hash(i + 9) - 0.5) * size * 1.3 * (1 - age * 0.5), u * (0.008 + hash(i + 3) * 0.016), `rgba(255, 196, 140, ${pull * (1 - age * 0.6)})`);
    }
  }

  // White, kept to the strip where there is no text.
  const white = smooth((p - 0.4) / 0.05) * (1 - smooth((p - 0.52) / 0.16));
  if (white > 0.01) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(Math.max(1, (w * 0.62) / u), 1);
    const flash = ctx.createRadialGradient(0, 0, 0, 0, 0, u * 0.85);
    flash.addColorStop(0, `rgba(255, 255, 255, ${white})`);
    flash.addColorStop(0.45, `rgba(255, 240, 226, ${0.75 * white})`);
    flash.addColorStop(1, "rgba(255, 220, 200, 0)");
    ctx.fillStyle = flash;
    ctx.fillRect(-u, -u, u * 2, u * 2);
    ctx.restore();
  }

  // What is left drifts, then comes together.
  if (p > 0.44) {
    const gone = 1 - smooth((p - 0.95) / 0.05);
    const whole = smooth((p - 0.56) / 0.2);
    ctx.globalAlpha = smooth((p - 0.44) / 0.06) * gone;
    // The Beyonders stand over it, and fade as it is made.
    const seen = smooth((p - 0.47) / 0.08) * mix(1, 0.34, smooth((p - 0.68) / 0.12)) * gone;
    const spread = Math.min(w * 0.36, u * 2.5);
    for (const [k, tall] of [[-1, 0.9], [-0.62, 1.04], [0.62, 1.04], [1, 0.9]]) beyonder(ctx, x + k * spread, h + u * 0.04, u * tall, t, seen);
    ctx.globalAlpha = smooth((p - 0.44) / 0.06) * gone;
    battleworld(ctx, x, y, size, whole, t);
    ctx.globalAlpha = 1;
  }

  // Ash of other universes.
  const ash = Math.min(40, Math.round((w * h * n) / 6000));
  for (let i = 0; i < ash; i++) {
    dot(ctx, hash(i * 13) * w + Math.sin(t * 0.5 + i) * 10, h - fall(i, t, 8 + hash(i) * 12, h, 10), 0.7 + hash(i + 4) * 0.9, `rgba(255, 170, 120, ${0.25 + 0.3 * Math.abs(Math.sin(t + i))})`);
  }
  ctx.restore();
}
