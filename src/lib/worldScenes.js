// Three more scenes behind event cards: a desert, a haunted night and a world
// made of pieces of others. Same terms as lib/edgeScenes.js.
import { hash } from "./lightning";
import { TAU, begin, dot, fall, inside, shape } from "./sceneTools";

// A filled ridge along the bottom; `top(x)` is its height above the bottom.
function ridge(ctx, w, h, top, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= w + 5; x += 5) ctx.lineTo(x, h - top(x));
  ctx.lineTo(w, h);
  ctx.fill();
}

/* ----- Dune: a hot day in the deep desert ----- */
function worm(ctx, x, foot, u, up, t) {
  if (up <= 0.02) return;
  // Its spine: out of the sand, over to the left, the mouth at the end.
  const tall = u * 1.02 * up, lean = u * 0.62 * up;
  const at = (k) => [x - lean * k * k + Math.sin(t * 0.9 + k * 3) * u * 0.02, foot - tall * Math.sin(k * 1.75) / Math.sin(1.571)];
  const thick = (k) => u * (0.2 - 0.035 * k);
  const rings = 22;
  for (let i = 0; i <= rings; i++) {
    const [px, py] = at(i / rings);
    dot(ctx, px, py, thick(i / rings) + 0.8, "#6d3312");
    dot(ctx, px, py, thick(i / rings), i % 2 ? "#b8713c" : "#a05c2c");
    dot(ctx, px - u * 0.05, py - u * 0.05, thick(i / rings) * 0.55, "rgba(255, 214, 160, 0.16)");
  }
  const [mx, my] = at(1), [bx, by] = at(0.9);
  const wide = u * 0.2 * (0.92 + 0.08 * Math.sin(t * 2.2));
  ctx.save();
  ctx.translate(mx, my);
  ctx.rotate(Math.atan2(my - by, mx - bx));
  ctx.scale(0.62, 1);
  dot(ctx, 0, 0, wide, "#7a3a16");
  dot(ctx, 0, 0, wide * 0.84, "#3a1207");
  for (const [ring, count] of [[0.8, 18], [0.55, 12]]) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU + t * 0.1;
      const p = (d, off) => [Math.cos(a + off) * wide * d, Math.sin(a + off) * wide * d];
      shape(ctx, [p(ring, -0.1), p(ring, 0.1), p(ring - 0.24, 0)], "#ffeccb");
    }
  }
  ctx.restore();
}
export function drawSandworm(ctx, { w, h, r, band, t, n }) {
  begin(ctx, w, h);
  inside(ctx, w, h, r);
  const u = band;

  // The sun, its heat, and two moons in the day sky.
  const sx = w * 0.8, sy = h - u * 1.15, sun = Math.min(u * 1.25, h * 0.36);
  for (let k = 4; k > 0; k--) dot(ctx, sx, sy, sun * (1 + k * 0.24 + 0.02 * Math.sin(t + k)), "rgba(255, 246, 214, 0.2)");
  dot(ctx, sx, sy, sun, "#fff3cf");
  for (const [mx, my, size] of [[0.76, 0.15, 0.13], [0.825, 0.09, 0.075]]) {
    dot(ctx, w * mx, h * my + 6, u * size, "rgba(196, 120, 66, 0.42)");
    dot(ctx, w * mx - u * size * 0.3, h * my + 6 - u * size * 0.25, u * size * 0.72, "rgba(255, 226, 178, 0.45)");
  }

  const far = (x) => u * (0.5 + 0.12 * Math.sin(x / (u * 1.9) + 1) + 0.06 * Math.sin(x / (u * 0.8)));
  const middle = (x) => u * (0.33 + 0.12 * Math.sin(x / (u * 1.5) + 3.4));
  const near = (x) => u * (0.16 + 0.1 * Math.sin(x / (u * 1.7) + 0.6));
  ridge(ctx, w, h, far, "#e09a52");

  // A caravan crossing the far ridge.
  const walked = (t * 3.2) % (w + u * 2);
  for (let i = 0; i < 6; i++) {
    const x = walked - u + (i + hash(i + 60) * 0.7) * u * 0.17;
    const y = h - far(x) + Math.sin(t * 5 + i) * 0.4;
    ctx.fillStyle = "#5d2a0e";
    ctx.beginPath(); ctx.ellipse(x, y - u * 0.055, u * 0.02, u * 0.065, 0, 0, TAU); ctx.fill();
    dot(ctx, x, y - u * 0.13, u * 0.019, "#5d2a0e");
  }

  // The worm rises, looks round and goes under again.
  const turn = (t / 13) % 1;
  const smooth = (k) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };
  const up = 0.34 + 0.66 * smooth(turn / 0.18) * (1 - smooth((turn - 0.72) / 0.2));
  const wx = w * 0.84, foot = h - u * 0.2;
  worm(ctx, wx, foot, u, up, t);
  ridge(ctx, w, h, middle, "#cd7a37");
  // Sand thrown up round it.
  for (let i = 0; i < 26; i++) {
    const age = (t * 0.8 + hash(i)) % 1;
    const side = (hash(i + 40) - 0.5) * 2;
    const y = h - middle(wx) + u * 0.04 - Math.sin(age * Math.PI) * u * (0.12 + hash(i + 7) * 0.24);
    dot(ctx, wx + side * u * (0.2 + age * 0.35), y, u * (0.018 + hash(i + 3) * 0.03), `rgba(240, 178, 104, ${0.85 * (1 - age)})`);
  }
  ridge(ctx, w, h, near, "#b05d25");
  // Ripples the wind leaves.
  ctx.strokeStyle = "rgba(255, 214, 160, 0.28)";
  ctx.lineWidth = 0.9;
  for (let k = 1; k < 4; k++) {
    ctx.beginPath();
    for (let x = 0; x <= w; x += 6) ctx.lineTo(x, h - near(x) + k * u * 0.055 + Math.sin(x / 9 + k) * 0.8);
    ctx.stroke();
  }

  // Sand on the wind, and spice glinting in it.
  const grains = Math.min(80, Math.round((w * h * n) / 2600));
  for (let i = 0; i < grains; i++) {
    const speed = 26 + hash(i) * 46;
    const x = ((hash(i + 11) * w + t * speed) % (w + 40)) - 20;
    const y = h * (0.12 + hash(i + 23) * 0.86) + Math.sin(t * 0.8 + i) * 5;
    if (i % 5) {
      ctx.strokeStyle = `rgba(176, 93, 37, ${0.12 + hash(i + 2) * 0.16})`;
      ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 6 + hash(i) * 12, y - 1); ctx.stroke();
    } else dot(ctx, x, y, 1.1, `rgba(226, 96, 14, ${0.35 + 0.4 * Math.abs(Math.sin(t * 2 + i))})`);
  }
  ctx.restore();
}

/* ----- Halloween: a haunted house at dusk ----- */
function bat(ctx, x, y, size, flap) {
  ctx.fillStyle = "#9a6cc4";
  ctx.beginPath();
  ctx.moveTo(x, y - size * 0.18);
  for (const s of [1, -1]) {
    const tip = y - size * 0.55 * flap;
    ctx.moveTo(x, y - size * 0.18);
    ctx.quadraticCurveTo(x + s * size * 0.45, y - size * (0.2 + 0.5 * flap), x + s * size, tip);
    ctx.quadraticCurveTo(x + s * size * 0.78, tip + size * 0.35, x + s * size * 0.55, y + size * 0.08);
    ctx.quadraticCurveTo(x + s * size * 0.35, y - size * 0.02, x, y + size * 0.3);
  }
  ctx.fill();
  dot(ctx, x, y, size * 0.17, "#9a6cc4");
  shape(ctx, [[x - size * 0.15, y - size * 0.05], [x - size * 0.13, y - size * 0.32], [x, y - size * 0.12], [x + size * 0.13, y - size * 0.32], [x + size * 0.15, y - size * 0.05]], "#9a6cc4");
}
function ghost(ctx, x, y, size, t, alpha) {
  ctx.fillStyle = `rgba(248, 243, 255, ${alpha})`;
  ctx.beginPath();
  ctx.arc(x, y, size * 0.5, Math.PI, 0);
  ctx.lineTo(x + size * 0.5, y + size * 0.75);
  for (let i = 0; i <= 12; i++) ctx.lineTo(x + size * (0.5 - i / 12), y + size * (0.75 + 0.1 * Math.sin((i / 12) * TAU * 1.5 + t * 3)));
  ctx.fill();
  const dark = `rgba(42, 16, 60, ${alpha})`;
  dot(ctx, x - size * 0.17, y, size * 0.075, dark);
  dot(ctx, x + size * 0.17, y, size * 0.075, dark);
  ctx.fillStyle = dark;
  ctx.beginPath(); ctx.ellipse(x, y + size * 0.23, size * 0.07, size * 0.11, 0, 0, TAU); ctx.fill();
}
function pumpkin(ctx, x, foot, size, t) {
  const y = foot - size * 0.42;
  const oval = (dx, rx, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(x + dx * size, y, rx * size, size * 0.42, 0, 0, TAU); ctx.fill(); };
  ctx.fillStyle = "#4c7a2a";
  ctx.fillRect(x - size * 0.05, y - size * 0.58, size * 0.11, size * 0.22);
  oval(-0.3, 0.25, "#d95d0c"); oval(0.3, 0.25, "#d95d0c");
  oval(-0.15, 0.25, "#f07818"); oval(0.15, 0.25, "#f07818");
  oval(0, 0.2, "#ff8f2e");
  const lit = 0.75 + 0.25 * Math.sin(t * 9 + x) * Math.sin(t * 5.3 + x);
  dot(ctx, x, y, size * 0.85, `rgba(255, 190, 60, ${0.14 * lit})`);
  const glow = `rgba(255, ${Math.round(205 + 40 * lit)}, 100, 1)`;
  const p = (a, b) => [x + a * size, y + b * size];
  shape(ctx, [p(-0.27, -0.04), p(-0.08, -0.04), p(-0.18, -0.2)], glow);
  shape(ctx, [p(0.27, -0.04), p(0.08, -0.04), p(0.18, -0.2)], glow);
  shape(ctx, [p(-0.32, 0.07), p(-0.18, 0.13), p(-0.12, 0.07), p(-0.02, 0.15), p(0.08, 0.07), p(0.18, 0.13), p(0.32, 0.07), p(0.17, 0.27), p(0.06, 0.21), p(-0.04, 0.29), p(-0.17, 0.25)], glow);
}
function house(ctx, x, foot, u, t) {
  const ink = "#1f0c33";
  const p = (a, b) => [x + a * u, foot - b * u];
  shape(ctx, [p(-0.38, 0), p(-0.38, 0.5), p(0.36, 0.5), p(0.36, 0)], ink);
  shape(ctx, [p(-0.46, 0.48), p(-0.04, 0.8), p(0.44, 0.48)], ink);
  shape(ctx, [p(0.14, 0), p(0.16, 0.8), p(0.42, 0.8), p(0.4, 0)], ink);
  shape(ctx, [p(0.09, 0.78), p(0.3, 1.18), p(0.47, 0.78)], ink);
  shape(ctx, [p(-0.3, 0.55), p(-0.3, 0.86), p(-0.19, 0.86), p(-0.19, 0.6)], ink);
  const pane = (a, b, wide, tall, i) => {
    const lit = hash(Math.floor(t * 2.4) + i * 17) > 0.16 ? 1 : 0.35;
    ctx.fillStyle = `rgba(255, 196, 74, ${lit})`;
    ctx.beginPath();
    ctx.roundRect(x + a * u, foot - (b + tall) * u, wide * u, tall * u, [wide * u * 0.5, wide * u * 0.5, 0, 0]);
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + (a + wide / 2) * u, foot - (b + tall) * u); ctx.lineTo(x + (a + wide / 2) * u, foot - b * u);
    ctx.moveTo(x + a * u, foot - (b + tall * 0.45) * u); ctx.lineTo(x + (a + wide) * u, foot - (b + tall * 0.45) * u);
    ctx.stroke();
  };
  pane(-0.28, 0.24, 0.12, 0.17, 1); pane(-0.09, 0.52, 0.1, 0.14, 2); pane(0.23, 0.56, 0.1, 0.16, 3); pane(0.22, 0.24, 0.11, 0.17, 4);
  shape(ctx, [p(-0.1, 0), p(-0.1, 0.22), p(0.04, 0.22), p(0.04, 0)], "#4a1d5c");
}
function deadTree(ctx, x, foot, tall) {
  ctx.strokeStyle = "#1f0c33";
  const limb = (px, py, a, long, wide) => {
    if (long < tall * 0.1) return;
    const qx = px + Math.cos(a) * long, qy = py + Math.sin(a) * long;
    ctx.lineWidth = wide;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(qx, qy); ctx.stroke();
    limb(qx, qy, a - 0.55, long * 0.66, wide * 0.62);
    limb(qx, qy, a + 0.42, long * 0.7, wide * 0.62);
  };
  limb(x, foot, -Math.PI / 2 + 0.08, tall * 0.4, tall * 0.085);
}
export function drawHaunted(ctx, { w, h, r, band, t, n }) {
  begin(ctx, w, h);
  inside(ctx, w, h, r);
  const u = band;

  for (let i = 0; i < Math.min(50, (w * h) / 3200); i++) {
    dot(ctx, hash(i * 3) * w, hash(i * 5 + 2) * (h - u), 0.7, `rgba(255, 236, 200, ${0.2 + 0.4 * Math.abs(Math.sin(t * 0.7 + i))})`);
  }
  // A harvest moon behind the house.
  const mx = w * 0.8, my = h - u * 1.05, moon = Math.min(u * 0.95, h * 0.34);
  for (let k = 3; k > 0; k--) dot(ctx, mx, my, moon * (1 + k * 0.2), "rgba(255, 178, 84, 0.12)");
  dot(ctx, mx, my, moon, "#ffc66b");
  for (const [a, b, size] of [[-0.4, -0.3, 0.17], [0.3, -0.5, 0.12], [-0.1, 0.1, 0.1], [0.45, 0.05, 0.14]]) dot(ctx, mx + a * moon, my + b * moon, moon * size, "rgba(226, 138, 52, 0.4)");

  // A cobweb in the corner.
  const web = Math.min(46, u * 0.75);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.36)";
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  const spoke = (i, d) => [w - Math.cos((i / 4) * (Math.PI / 2)) * d, Math.sin((i / 4) * (Math.PI / 2)) * d];
  for (let i = 0; i <= 4; i++) { ctx.moveTo(w, 0); ctx.lineTo(...spoke(i, web)); }
  for (const d of [0.35, 0.62, 0.9]) {
    ctx.moveTo(...spoke(0, web * d));
    for (let i = 1; i <= 4; i++) ctx.quadraticCurveTo(...spoke(i - 0.5, web * d * 0.82), ...spoke(i, web * d));
  }
  ctx.stroke();

  const ground = (x) => u * (0.2 + 0.07 * Math.sin(x / (u * 1.6) + 2));
  ridge(ctx, w, h, (x) => u * (0.36 + 0.1 * Math.sin(x / (u * 1.2))), "#5b1d5e");
  house(ctx, mx, h - u * 0.16, u, t);
  deadTree(ctx, w * 0.8 - u * 1.05, h - u * 0.16, u * 0.95);
  deadTree(ctx, u * 0.32, h - u * 0.16, u * 0.8);
  ridge(ctx, w, h, ground, "#1f0c33");

  // Graves and pumpkins between the trees.
  for (const [x, size] of [[w * 0.34, 0.26], [w * 0.41, 0.2], [w * 0.52, 0.24]]) {
    ctx.fillStyle = "#6f5a86";
    ctx.beginPath(); ctx.roundRect(x, h - ground(x) - u * size * 0.86, u * size * 0.72, u * size, [u * size * 0.36, u * size * 0.36, 0, 0]); ctx.fill();
    ctx.fillStyle = "#3d2553";
    ctx.fillRect(x + u * size * 0.32, h - ground(x) - u * size * 0.66, u * size * 0.09, u * size * 0.42);
    ctx.fillRect(x + u * size * 0.21, h - ground(x) - u * size * 0.52, u * size * 0.31, u * size * 0.08);
  }
  pumpkin(ctx, u * 0.78, h - u * 0.07, u * 0.42, t);
  pumpkin(ctx, u * 1.16, h - u * 0.05, u * 0.28, t + 3);
  pumpkin(ctx, w - u * 0.3, h - u * 0.06, u * 0.34, t + 7);

  ghost(ctx, w * 0.46 + Math.sin(t * 0.5) * u * 0.35, h - u * 0.72 + Math.sin(t * 1.3) * u * 0.07, u * 0.27, t, 0.82);
  if (n > 0.8) ghost(ctx, w * 0.93 + Math.sin(t * 0.4 + 2) * u * 0.15, h * 0.42 + Math.sin(t * 1.1 + 1) * u * 0.1, u * 0.24, t + 1, 0.5);

  const bats = Math.round(5 * n);
  for (let i = 0; i < bats; i++) {
    const x = w * 0.45 + ((hash(i * 7) * w * 0.7 + t * (16 + hash(i) * 14)) % (w * 0.7));
    const y = h * (0.12 + hash(i * 11 + 3) * 0.5) + Math.sin(t * 1.4 + i * 2) * u * 0.14;
    bat(ctx, x, y, u * (0.13 + hash(i + 2) * 0.1), Math.sin(t * 11 + i * 2));
  }
  // Mist along the ground.
  for (let i = 0; i < 5; i++) {
    const x = ((i / 5) * w * 1.3 + t * 7) % (w * 1.3) - w * 0.15;
    ctx.fillStyle = "rgba(226, 190, 240, 0.09)";
    ctx.beginPath(); ctx.ellipse(x, h - u * 0.1, w * 0.17, u * 0.1, 0, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

/* ----- Secret Wars: Battleworld, printed like a comic ----- */
const INK = "#16091c";
// The realms stitched into Battleworld: their ground, and what stands there.
const REALMS = [
  ["#7fd3f2", "ice"], ["#e8482f", "lava"], ["#5b6bd6", "city"], ["#3fae5a", "jungle"], ["#f2b632", "pyramid"], ["#a35ad0", "castle"], ["#2fb8a6", "city"], ["#d98b4a", "dome"],
];
function inked(ctx, points, fill, wide) {
  shape(ctx, points, fill);
  ctx.strokeStyle = INK;
  ctx.lineWidth = wide;
  ctx.stroke();
}
function landmark(ctx, kind, u, line, t) {
  const p = (...xy) => xy.map(([a, b]) => [a * u, -b * u]);
  if (kind === "ice") {
    inked(ctx, p([-0.24, -0.03], [-0.15, 0.24], [-0.06, -0.03]), "#d9f5ff", line);
    inked(ctx, p([-0.08, -0.03], [0.04, 0.38], [0.14, -0.03]), "#ffffff", line);
    inked(ctx, p([0.1, -0.03], [0.19, 0.2], [0.26, -0.03]), "#d9f5ff", line);
  } else if (kind === "lava") {
    inked(ctx, p([-0.27, -0.03], [-0.08, 0.3], [0.08, 0.3], [0.27, -0.03]), "#6b1f2a", line);
    shape(ctx, p([-0.08, 0.3], [0.08, 0.3], [0.05, 0.14], [0.01, 0.2], [-0.03, 0.08]), "#ffb52e");
    for (let i = 0; i < 4; i++) {
      const age = (t * 0.5 + i / 4) % 1;
      dot(ctx, Math.sin(i * 4) * u * 0.12 * age, -u * (0.3 + age * 0.28), u * 0.035 * (1 - age) + 0.4, "#ffb52e");
    }
  } else if (kind === "city") {
    for (const [a, wide, tall] of [[-0.23, 0.13, 0.26], [-0.09, 0.15, 0.42], [0.08, 0.14, 0.3]]) {
      inked(ctx, p([a, -0.03], [a, tall], [a + wide, tall], [a + wide, -0.03]), "#e8edff", line);
      ctx.fillStyle = INK;
      for (let b = 0.06; b < tall - 0.05; b += 0.08) ctx.fillRect((a + wide * 0.25) * u, -(b + 0.03) * u, wide * 0.5 * u, u * 0.028);
    }
  } else if (kind === "jungle") {
    for (const [a, tall] of [[-0.15, 0.22], [0.03, 0.33], [0.18, 0.2]]) {
      ctx.strokeStyle = INK; ctx.lineWidth = line * 1.5;
      ctx.beginPath(); ctx.moveTo(a * u, u * 0.03); ctx.lineTo(a * u, -tall * u); ctx.stroke();
      dot(ctx, a * u, -tall * u, u * 0.105 + line * 0.6, INK);
      dot(ctx, a * u, -tall * u, u * 0.105, "#8fe06a");
    }
  } else if (kind === "pyramid") {
    inked(ctx, p([-0.27, -0.03], [-0.03, 0.32], [0.2, -0.03]), "#ffdf7e", line);
    inked(ctx, p([-0.03, 0.32], [0.2, -0.03], [0.05, -0.03]), "#d08c18", line);
  } else if (kind === "castle") {
    inked(ctx, p([-0.18, -0.03], [-0.18, 0.2], [0.18, 0.2], [0.18, -0.03]), "#e6cdf7", line);
    for (const a of [-0.24, 0.12]) {
      inked(ctx, p([a, -0.03], [a, 0.3], [a + 0.12, 0.3], [a + 0.12, -0.03]), "#e6cdf7", line);
      inked(ctx, p([a - 0.03, 0.3], [a + 0.06, 0.46], [a + 0.15, 0.3]), "#e8482f", line);
    }
  } else {
    ctx.fillStyle = "#bff3ea"; ctx.strokeStyle = INK; ctx.lineWidth = line;
    ctx.beginPath(); ctx.arc(0, u * 0.03, u * 0.24, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -u * 0.21); ctx.lineTo(0, -u * 0.34); ctx.stroke();
    dot(ctx, 0, -u * 0.36, u * 0.035, "#e8482f");
  }
}
// One of the Beyonders: no face, only light in the shape of someone.
function beyonder(ctx, x, foot, tall, t) {
  const sway = Math.sin(t * 0.8 + x) * tall * 0.012;
  const body = (grow, fill) => {
    const g = grow;
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(x + sway, foot - tall * 0.9, tall * 0.065 + g, tall * 0.095 + g, 0, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + sway - tall * 0.035 - g, foot - tall * 0.81);
    ctx.quadraticCurveTo(x + sway - tall * 0.17 - g, foot - tall * 0.78 - g, x - tall * 0.15 - g, foot - tall * 0.5);
    ctx.lineTo(x - tall * 0.2 - g, foot);
    ctx.lineTo(x + tall * 0.2 + g, foot);
    ctx.lineTo(x + tall * 0.15 + g, foot - tall * 0.5);
    ctx.quadraticCurveTo(x + sway + tall * 0.17 + g, foot - tall * 0.78 - g, x + sway + tall * 0.035 + g, foot - tall * 0.81);
    ctx.fill();
  };
  const lit = 0.8 + 0.2 * Math.sin(t * 2.1 + x);
  body(tall * 0.1, `rgba(255, 244, 190, ${0.2 * lit})`);
  body(tall * 0.05, `rgba(255, 244, 190, ${0.4 * lit})`);
  body(tall * 0.018, INK);
  body(0, "#ffffff");
}
export function drawBattleworld(ctx, { w, h, r, band, t, n }) {
  begin(ctx, w, h);
  inside(ctx, w, h, r);
  const u = band;
  const line = Math.max(1.1, u * 0.024);
  // The rift opens behind the Beyonders, clear of any text.
  const rx = w * 0.82, ry = h - u * 0.72;

  // Rays from the rift, as a comic draws power.
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * TAU + t * 0.03, wide = 0.05 + hash(i) * 0.05;
    const far = w + h;
    shape(ctx, [[rx, ry], [rx + Math.cos(a - wide) * far, ry + Math.sin(a - wide) * far], [rx + Math.cos(a + wide) * far, ry + Math.sin(a + wide) * far]], "rgba(255, 92, 60, 0.15)");
  }
  // Halftone, its dots growing towards the bottom right.
  const step = w * h > 2e5 ? 11 : 8;
  ctx.fillStyle = "rgba(60, 4, 40, 0.3)";
  ctx.beginPath();
  for (let j = 0; j * step < h; j++) {
    for (let i = 0; i * step < w + step; i++) {
      const x = (i + (j % 2) / 2) * step, y = j * step;
      const size = step * 0.37 * Math.max(0, (x / w) * 0.55 + (y / h) * 0.75 - 0.42);
      if (size > 0.35) { ctx.moveTo(x + size, y); ctx.arc(x, y, size, 0, TAU); }
    }
  }
  ctx.fill();

  // The rift: a tear in the sky with white behind it.
  const tear = Math.min(u * 0.9, w * 0.15);
  const beat = 1 + 0.07 * Math.sin(t * 2.3);
  const jag = (grow) => Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * TAU;
    const d = (i % 2 ? 0.42 : 1) * (0.75 + 0.35 * hash(i * 3 + Math.floor(t * 5) * 0.001)) * tear * beat + grow;
    return [rx + Math.cos(a) * d * 1.25, ry + Math.sin(a) * d * 0.62];
  });
  inked(ctx, jag(u * 0.1), "#ffd93b", line);
  inked(ctx, jag(0), "#fff6c4", line);

  // Broken pieces of other worlds drifting in.
  const pieces = Math.round(6 * n);
  for (let i = 0; i < pieces; i++) {
    const x = w * (0.66 + hash(i * 13) * 0.32) + Math.sin(t * 0.4 + i) * 6;
    const y = fall(i, t, 7 + hash(i) * 7, h, 20);
    const size = u * (0.09 + hash(i * 5 + 1) * 0.1), turn = t * 0.25 * (i % 2 ? 1 : -1) + i;
    const corners = Array.from({ length: 6 }, (_, k) => {
      const a = (k / 6) * TAU + turn, d = size * (0.65 + 0.5 * hash(i * 9 + k));
      return [x + Math.cos(a) * d, y + Math.sin(a) * d];
    });
    inked(ctx, corners, REALMS[i % REALMS.length][0], line);
    shape(ctx, [corners[0], corners[1], corners[2], [x, y]], "rgba(255, 255, 255, 0.4)");
  }

  // Battleworld's horizon, every realm its own ground.
  const top = (x) => u * (0.16 + 0.2 * Math.sin((x / w) * Math.PI));
  const count = Math.max(4, Math.round(w / (u * 1.02)));
  const wide = w / count;
  // Three Beyonders stand behind the world, over it.
  const bx = w * 0.82;
  for (const [dx, tall] of [[-0.42, 0.78], [0.42, 0.78], [0, 0.98]]) beyonder(ctx, bx + dx * u, h - top(bx) + u * 0.06, u * tall, t);
  for (let i = 0; i < count; i++) {
    const a = i * wide, b = (i + 1) * wide, slant = (k) => (hash(k * 7 + 2) - 0.5) * wide * 0.4;
    const [ground, kind] = REALMS[(i * 3 + 1) % REALMS.length];
    const middle = (a + b) / 2;
    if (Math.abs(middle - bx) > u * 0.75) {
      ctx.save();
      ctx.translate(middle, h - top(middle));
      ctx.rotate(((middle / w) - 0.5) * 0.16);
      landmark(ctx, kind, u, line, t + i);
      ctx.restore();
    }
    const edge = [];
    for (let k = 0; k <= 8; k++) { const x = a + (wide * k) / 8; edge.push([x, h - top(x)]); }
    inked(ctx, [...edge, [b + (i === count - 1 ? 0 : slant(i + 1)), h + 4], [a + (i ? slant(i) : 0), h + 4]], ground, line * 1.5);
  }
  ctx.restore();
}
