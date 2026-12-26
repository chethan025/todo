// Three more scenes behind event cards: a ride through the desert, a haunted
// night and a white throne. Same terms as lib/edgeScenes.js.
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

/* ----- Secret Wars: the white throne, and Battleworld behind it ----- */
const GOLD = "#a97a18";
// The broken worlds as pieces of porcelain, mended with gold.
const CELLS = (() => {
  const cells = [];
  const at = (ring, i, count) => {
    const a = ((i + (hash(ring * 40 + i) - 0.5) * 0.35) / count) * TAU;
    const d = [0, 0.36, 0.72, 1.02][ring] * (ring < 3 ? 0.74 + hash(ring * 9 + i * 3) * 0.5 : 1);
    return [Math.cos(a) * d, Math.sin(a) * d];
  };
  cells.push(Array.from({ length: 6 }, (_, i) => at(1, i, 6)));
  for (let i = 0; i < 6; i++) cells.push([at(1, i, 6), at(1, (i + 1) % 6, 6), at(2, (i + 1) % 6, 6), at(2, i, 6)]);
  for (let i = 0; i < 6; i++) {
    const a = at(2, i, 6), b = at(2, (i + 1) % 6, 6), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    cells.push([a, c, at(3, i * 2 + 1, 12), at(3, i * 2, 12)], [c, b, at(3, (i * 2 + 2) % 12, 12), at(3, i * 2 + 1, 12)]);
  }
  // Every border broken up, the same from both of its sides.
  const crack = (a, b) => {
    const flip = a[0] > b[0] || (a[0] === b[0] && a[1] > b[1]);
    const [p, q] = flip ? [b, a] : [a, b];
    const line = Array.from({ length: 5 }, (_, i) => {
      const k = i / 5, off = i ? (hash(p[0] * 91 + q[1] * 57 + i * 13) - 0.5) * 0.2 : 0;
      return [mix(p[0], q[0], k) - (q[1] - p[1]) * off, mix(p[1], q[1], k) + (q[0] - p[0]) * off];
    });
    return flip ? [a, ...line.slice(1).reverse()] : line;
  };
  return cells.map((cell) => cell.flatMap((a, i) => crack(a, cell[(i + 1) % cell.length])));
})();
const PORCELAIN = ["#e8d9b6", "#d8c293", "#e0cda2", "#efe4c9", "#cbb27c"];
function battleworld(ctx, x, y, size, t) {
  const halo = ctx.createRadialGradient(x, y, size * 0.8, x, y, size * 1.7);
  halo.addColorStop(0, `rgba(232, 190, 92, ${0.4 + 0.06 * Math.sin(t * 0.7)})`);
  halo.addColorStop(1, "rgba(232, 190, 92, 0)");
  ctx.fillStyle = halo;
  ctx.fillRect(x - size * 1.7, y - size * 1.7, size * 3.4, size * 3.4);
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, size, 0, TAU); ctx.clip();
  ctx.fillStyle = "#e6b84c";
  ctx.fillRect(x - size, y - size, size * 2, size * 2);
  CELLS.forEach((cell, i) => {
    shape(ctx, cell.map(([px, py]) => [x + px * size, y + py * size]), PORCELAIN[(i * 7) % PORCELAIN.length]);
    // Light runs along the seams, one piece after another.
    const lit = Math.max(0, Math.sin(t * 0.6 + i * 0.7)) ** 3;
    ctx.strokeStyle = `rgb(${mix(190, 246, lit)}, ${mix(143, 205, lit)}, ${mix(42, 104, lit)})`;
    ctx.lineWidth = Math.max(0.8, size * 0.026);
    ctx.stroke();
  });
  const shade = ctx.createRadialGradient(x - size * 0.35, y - size * 0.45, size * 0.3, x, y, size * 1.15);
  shade.addColorStop(0, "rgba(255, 250, 236, 0.4)");
  shade.addColorStop(0.5, "rgba(120, 92, 40, 0)");
  shade.addColorStop(1, "rgba(120, 88, 34, 0.55)");
  ctx.fillStyle = shade;
  ctx.fillRect(x - size, y - size, size * 2, size * 2);
  ctx.restore();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = Math.max(0.8, size * 0.02);
  ctx.beginPath(); ctx.arc(x, y, size, 0, TAU); ctx.stroke();
}
// A blade of white stone: lit on one side, gold along its edge.
function blade(ctx, foot, half, tip, low, line) {
  const [fx, fy] = foot, [tx, ty] = tip;
  const waist = [mix(fx, tx, 0.72), mix(fy, ty, 0.72)];
  shape(ctx, [[fx - half, fy], [waist[0] - half * 0.8, waist[1]], tip, [tx, fy - low], [fx, fy]], "#ffffff");
  shape(ctx, [[fx + half, fy], [waist[0] + half * 0.8, waist[1]], tip, [fx, fy]], "#e2d9c8");
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = line;
  ctx.beginPath(); ctx.moveTo(fx - half, fy); ctx.lineTo(waist[0] - half * 0.8, waist[1]); ctx.lineTo(tx, ty); ctx.lineTo(waist[0] + half * 0.8, waist[1]); ctx.lineTo(fx + half, fy); ctx.stroke();
}
function throne(ctx, x, foot, u, t) {
  const p = (a, b) => [x + a * u, foot - b * u];
  const line = Math.max(0.7, u * 0.009);
  const steps = 4, rise = 0.045;
  // The back: a crown of blades, tallest in the middle.
  for (const [a, tip, high, half] of [[0.23, 0.36, 0.6, 0.045], [0.17, 0.245, 0.77, 0.05], [0.095, 0.12, 0.92, 0.052]]) {
    for (const s of [-1, 1]) blade(ctx, p(s * a, 0.2), half * u, p(s * tip, high), 0, line);
  }
  blade(ctx, p(0, 0.2), 0.07 * u, p(0, 1.06), 0, line);
  dot(ctx, ...p(0, 0.8), u * 0.02, "#e6b84c");

  // Steps, wide and low.
  for (let i = 0; i < steps; i++) {
    const wide = 0.66 - i * 0.095, y = i * rise;
    shape(ctx, [p(-wide, y), p(-wide, y + rise), p(wide, y + rise), p(wide, y)], ["#d9cfbc", "#e4dccc", "#eee7da", "#f6f1e7"][i]);
    ctx.fillStyle = GOLD;
    ctx.fillRect(x - wide * u, foot - (y + rise) * u, wide * 2 * u, line);
  }
  const seat = steps * rise;
  shape(ctx, [p(-0.21, seat), p(-0.21, seat + 0.18), p(0.21, seat + 0.18), p(0.21, seat)], "#efe8db");
  // Arms of the throne.
  for (const s of [-1, 1]) {
    shape(ctx, [p(s * 0.18, seat), p(s * 0.18, seat + 0.27), p(s * 0.265, seat + 0.27), p(s * 0.265, seat)], s < 0 ? "#fffdf9" : "#ded4c1");
    ctx.fillStyle = GOLD;
    ctx.fillRect(x + (s < 0 ? -0.275 : 0.17) * u, foot - (seat + 0.285) * u, 0.105 * u, u * 0.02);
  }

  // The one who sits there: hood, cloak, no face.
  const stir = Math.sin(t * 0.8) * 0.006;
  const curve = (...points) => { ctx.beginPath(); ctx.moveTo(...points[0]); for (let i = 1; i < points.length; i += 2) ctx.quadraticCurveTo(...points[i], ...points[i + 1]); ctx.closePath(); };
  const cloth = ctx.createLinearGradient(x - 0.2 * u, 0, x + 0.2 * u, 0);
  cloth.addColorStop(0, "#d6cab4"); cloth.addColorStop(0.42, "#f7f1e6"); cloth.addColorStop(1, "#ab9b7e");
  ctx.fillStyle = cloth;
  ctx.strokeStyle = "#8a6a2a";
  ctx.lineWidth = line * 0.9;
  // The cloak over the arms and down the steps.
  curve(p(-0.06, seat + 0.42), p(-0.2, seat + 0.41), p(-0.2, seat + 0.25), p(-0.17, seat + 0.1), p(-0.25 - stir, 0.04), p(0, 0.09), p(0.25 + stir, 0.04), p(0.17, seat + 0.1), p(0.2, seat + 0.25), p(0.2, seat + 0.41), p(0.06, seat + 0.42), p(0, seat + 0.44), p(-0.06, seat + 0.42));
  ctx.fill(); ctx.stroke();
  // What he wears under it, knees apart.
  shape(ctx, [p(-0.055, seat + 0.36), p(0.055, seat + 0.36), p(0.1, seat + 0.13), p(0.085, 0.1), p(-0.085, 0.1), p(-0.1, seat + 0.13)], "#5b4a2f");
  shape(ctx, [p(-0.085, seat + 0.14), p(-0.02, seat + 0.14), p(-0.028, 0.1), p(-0.08, 0.1)], "#7d6841");
  shape(ctx, [p(0.02, seat + 0.14), p(0.085, seat + 0.14), p(0.08, 0.1), p(0.028, 0.1)], "#6b5836");
  ctx.fillStyle = "#e6b84c";
  ctx.fillRect(x - 0.075 * u, foot - (seat + 0.19) * u, 0.15 * u, u * 0.024);
  // Hands at rest.
  for (const s of [-1, 1]) dot(ctx, ...p(s * 0.215, seat + 0.3), u * 0.027, "#6b5836");
  // Hood.
  ctx.fillStyle = cloth;
  curve(p(0, seat + 0.61), p(-0.1, seat + 0.58), p(-0.088, seat + 0.44), p(-0.05, seat + 0.37), p(0, seat + 0.36), p(0.05, seat + 0.37), p(0.088, seat + 0.44), p(0.1, seat + 0.58), p(0, seat + 0.61));
  ctx.fill(); ctx.stroke();
  oval(ctx, ...p(0, seat + 0.468), u * 0.046, u * 0.065, "#2b2114");
  for (const s of [-1, 1]) oval(ctx, ...p(s * 0.018, seat + 0.478), u * 0.009, u * 0.0045, `rgba(255, 214, 120, ${0.7 + 0.3 * Math.sin(t * 0.9)})`);
  // Gold at the shoulders.
  for (const s of [-1, 1]) { dot(ctx, ...p(s * 0.082, seat + 0.385), u * 0.023, GOLD); dot(ctx, ...p(s * 0.082, seat + 0.388), u * 0.014, "#f3cf74"); }
}
export function drawThrone(ctx, { w, h, r, band, t, n }) {
  begin(ctx, w, h);
  inside(ctx, w, h, r);
  const u = band, x = w / 2, foot = h - u * 0.03;

  // Veins in the marble.
  for (let i = 0; i < 5; i++) {
    const vx = w * (0.52 + i * 0.12), lean = 30 + hash(i) * 50;
    ctx.strokeStyle = i % 2 ? "rgba(185, 138, 36, 0.2)" : "rgba(120, 112, 98, 0.13)";
    ctx.lineWidth = 0.6 + hash(i + 4) * 0.7;
    ctx.beginPath();
    ctx.moveTo(vx + lean, -2);
    const at = (k) => [vx + lean * (1 - k / 3) + (hash(i * 20 + k) - 0.5) * 34, (h * k) / 6];
    for (let k = 1; k <= 6; k++) { const a = at(k), b = at(k + 1); ctx.quadraticCurveTo(...a, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
    ctx.stroke();
  }

  // His hall: towers either side, paler the further they are.
  for (let i = 7; i > 0; i--) {
    for (const s of [-1, 1]) {
      const tx = x + s * u * (0.72 + i * 0.36), high = u * (0.36 + 0.3 * hash(i * 5 + 1) + (i % 2) * 0.1), half = u * 0.06;
      const tone = `rgba(${200 + i * 3}, ${188 + i * 4}, ${160 + i * 6}, ${0.75 - i * 0.07})`;
      shape(ctx, [[tx - half, h], [tx - half * 0.8, h - high], [tx, h - high - u * 0.2], [tx + half * 0.8, h - high], [tx + half, h]], tone);
      ctx.strokeStyle = `rgba(185, 138, 36, ${0.42 - i * 0.045})`;
      ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(tx, h); ctx.lineTo(tx, h - high - u * 0.26); ctx.stroke();
    }
  }
  battleworld(ctx, x, h - u * 0.55, u * 0.45, t);
  // Mist over the floor.
  const mist = ctx.createLinearGradient(0, h - u * 0.34, 0, h);
  mist.addColorStop(0, "rgba(255, 252, 244, 0)");
  mist.addColorStop(1, "rgba(255, 250, 238, 0.95)");
  ctx.fillStyle = mist;
  ctx.fillRect(0, h - u * 0.34, w, u * 0.34);
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, foot, w, Math.max(0.7, u * 0.009));
  throne(ctx, x, foot, u * 0.92, t);

  // Gold dust, rising.
  const motes = Math.min(34, Math.round((w * h * n) / 5500));
  for (let i = 0; i < motes; i++) {
    const y = h - fall(i, t, 5 + hash(i) * 8, h, 8);
    dot(ctx, hash(i * 13) * w + Math.sin(t * 0.4 + i) * 9, y, 0.6 + hash(i + 4) * 0.9, `rgba(201, 150, 40, ${0.25 + 0.45 * Math.abs(Math.sin(t * 0.9 + i))})`);
  }
  ctx.restore();
}
