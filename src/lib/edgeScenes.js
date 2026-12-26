// What is drawn on a canvas behind an event's card (ui/EdgeScene.jsx), by
// animation. Each draws one moment: `t` in seconds, on a box w × h with
// corner radius r. `band` is the strip kept free of text at the bottom, where
// the scenery stands; `n` is how much falls or flies (0.6 to 1.6).
import { ROOM, drawLightning, hash } from "./lightning";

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
function dot(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}
function shape(ctx, points, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
}
// Falling from above the box to below it, over and over.
const fall = (i, t, speed, h, room) => ((hash(i + 20) + (t * speed) / (h + 2 * room)) % 1) * (h + 2 * room) - room;

/* ----- Christmas: a white winter day ----- */
function snowflake(ctx, x, y, size, turn, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.strokeStyle = `rgba(104, 160, 212, ${alpha})`;
  ctx.lineWidth = Math.max(0.8, size * 0.13);
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    const at = (d, side) => [Math.cos(a) * d - Math.sin(a) * side, Math.sin(a) * d + Math.cos(a) * side];
    ctx.moveTo(0, 0);
    ctx.lineTo(...at(size, 0));
    ctx.moveTo(...at(size * 0.85, size * 0.3));
    ctx.lineTo(...at(size * 0.55, 0));
    ctx.lineTo(...at(size * 0.85, -size * 0.3));
  }
  ctx.stroke();
  ctx.restore();
}
function pine(ctx, x, foot, tall, green) {
  shape(ctx, [[x - tall * 0.05, foot], [x + tall * 0.05, foot], [x + tall * 0.05, foot - tall * 0.2], [x - tall * 0.05, foot - tall * 0.2]], "#8a5a3b");
  for (let k = 0; k < 3; k++) {
    const top = foot - tall + k * tall * 0.2;
    const deep = tall * 0.44;
    const half = tall * (0.19 + k * 0.08);
    shape(ctx, [[x, top], [x + half, top + deep], [x - half, top + deep]], green);
    // Snow on the tip of each tier.
    shape(ctx, [[x, top], [x + half * 0.42, top + deep * 0.42], [x + half * 0.12, top + deep * 0.34], [x - half * 0.1, top + deep * 0.46], [x - half * 0.42, top + deep * 0.42]], "#ffffff");
  }
}
function christmasTree(ctx, x, foot, tall, t) {
  shape(ctx, [[x - tall * 0.06, foot], [x + tall * 0.06, foot], [x + tall * 0.06, foot - tall * 0.2], [x - tall * 0.06, foot - tall * 0.2]], "#7a4a2c");
  for (let k = 3; k >= 0; k--) {
    const top = foot - tall * 0.94 + k * tall * 0.17;
    const half = tall * (0.15 + k * 0.075);
    shape(ctx, [[x, top], [x + half, top + tall * 0.33], [x - half, top + tall * 0.33]], k % 2 ? "#1f8a4c" : "#25a05a");
  }
  // Baubles, lit in turn.
  const baubles = [[0, 0.66], [-0.09, 0.53], [0.1, 0.5], [-0.17, 0.36], [0.02, 0.38], [0.19, 0.34], [-0.26, 0.2], [-0.09, 0.2], [0.09, 0.22], [0.27, 0.19]];
  baubles.forEach(([bx, by], i) => {
    const color = ["226, 44, 60", "255, 196, 46", "64, 140, 255"][i % 3];
    const lit = 0.5 + 0.5 * Math.sin(t * 2.4 + i * 2.1);
    dot(ctx, x + bx * tall, foot - by * tall, tall * 0.075, `rgba(${color}, ${0.35 * lit})`);
    dot(ctx, x + bx * tall, foot - by * tall, tall * 0.036, `rgb(${color})`);
  });
  const star = Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * TAU - Math.PI / 2;
    const d = tall * (i % 2 ? 0.045 : 0.1);
    return [x + Math.cos(a) * d, foot - tall * 0.95 + Math.sin(a) * d];
  });
  dot(ctx, x, foot - tall * 0.95, tall * 0.16, `rgba(255, 200, 60, ${0.2 + 0.15 * Math.sin(t * 2)})`);
  shape(ctx, star, "#f7b500");
}
function present(ctx, x, foot, size, box, ribbon) {
  ctx.fillStyle = box;
  ctx.fillRect(x, foot - size, size * 1.2, size);
  ctx.fillStyle = ribbon;
  ctx.fillRect(x + size * 0.5, foot - size, size * 0.2, size);
  dot(ctx, x + size * 0.42, foot - size * 1.08, size * 0.17, ribbon);
  dot(ctx, x + size * 0.78, foot - size * 1.08, size * 0.17, ribbon);
}
function snowman(ctx, x, foot, tall) {
  const ball = (y, r) => { dot(ctx, x, y, r + 0.8, "#b9d2e8"); dot(ctx, x, y, r, "#ffffff"); };
  ball(foot - tall * 0.24, tall * 0.26);
  ball(foot - tall * 0.62, tall * 0.19);
  // Scarf, hat, face.
  ctx.fillStyle = "#d62839";
  ctx.fillRect(x - tall * 0.16, foot - tall * 0.5, tall * 0.32, tall * 0.07);
  ctx.fillRect(x + tall * 0.06, foot - tall * 0.5, tall * 0.08, tall * 0.22);
  ctx.fillStyle = "#27384a";
  ctx.fillRect(x - tall * 0.19, foot - tall * 0.79, tall * 0.38, tall * 0.045);
  ctx.fillRect(x - tall * 0.12, foot - tall, tall * 0.24, tall * 0.22);
  dot(ctx, x - tall * 0.06, foot - tall * 0.66, tall * 0.022, "#27384a");
  dot(ctx, x + tall * 0.06, foot - tall * 0.66, tall * 0.022, "#27384a");
  shape(ctx, [[x, foot - tall * 0.62], [x + tall * 0.17, foot - tall * 0.58], [x, foot - tall * 0.57]], "#f28c28");
}
function hill(ctx, w, h, high, wide, shift, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= w; x += 6) ctx.lineTo(x, h - high * (0.72 + 0.28 * Math.sin(x / wide + shift)));
  ctx.lineTo(w, h);
  ctx.fill();
}
function drawChristmas(ctx, { w, h, r, band, t, n }) {
  begin(ctx, w, h);
  ctx.save();
  inside(ctx, w, h, r);
  const flakes = Math.min(46, Math.round((w * h * n) / 5200));
  for (let i = 0; i < flakes; i++) {
    const size = 2.6 + hash(i) * 4.6;
    const x = (((i + 1) * 0.618) % 1) * w + Math.sin(t * 0.6 + i * 1.7) * 9;
    snowflake(ctx, x, fall(i, t, 9 + size * 2.4, h, 10), size, t * 0.35 * (i % 2 ? 1 : -1) + i, 0.34 + hash(i + 5) * 0.3);
  }
  const u = band;
  hill(ctx, w, h, u * 0.52, w / 7, 1, "#d3e6f6");
  const pines = Math.max(5, Math.round(w / (u * 0.95)));
  for (let i = 0; i < pines; i++) {
    const x = ((i + 0.5 + (hash(i * 7) - 0.5) * 0.5) / pines) * w;
    if (Math.abs(x - w * 0.84) < u * 0.6 || Math.abs(x - w * 0.14) < u * 0.45) continue;
    pine(ctx, x, h - u * 0.26, u * (0.42 + hash(i * 3) * 0.24), i % 2 ? "#3f8f6b" : "#5aa583");
  }
  hill(ctx, w, h, u * 0.33, w / 5, 3.6, "#ffffff");
  christmasTree(ctx, w * 0.84, h - u * 0.12, u * 0.9, t);
  present(ctx, w * 0.84 - u * 0.62, h - u * 0.1, u * 0.2, "#d62839", "#ffd15c");
  present(ctx, w * 0.84 + u * 0.36, h - u * 0.08, u * 0.24, "#2f7fd1", "#ffffff");
  snowman(ctx, w * 0.14, h - u * 0.12, u * 0.68);
  ctx.restore();

  // Snow lying along the top of the card.
  const drift = (lift, fill) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(r * 0.5, 3);
    for (let x = r * 0.5; x <= w - r * 0.5; x += 5) {
      const edge = Math.min(1, (x - r * 0.5) / 22, (w - r * 0.5 - x) / 22);
      ctx.lineTo(x, 2 - lift * edge * (0.7 + 0.3 * Math.sin(x / 23) * Math.sin(x / 57 + 1)));
    }
    ctx.lineTo(w - r * 0.5, 3);
    for (let x = w - r * 0.5; x >= r * 0.5; x -= 5) ctx.lineTo(x, 3 + 2.6 * Math.abs(Math.sin(x / 17)));
    ctx.fill();
  };
  drift(8.5, "#bcd6ec");
  drift(7, "#ffffff");
  ctx.restore();
}

/* ----- New Year: a party under a blue night sky ----- */
const PARTY = ["255, 95, 162", "255, 209, 92", "94, 224, 193", "150, 200, 255", "255, 140, 80"];
function drawNewYear(ctx, { w, h, r, band, t, n }) {
  begin(ctx, w, h);
  inside(ctx, w, h, r);

  const stars = Math.min(120, Math.round((w * h) / 1500));
  for (let i = 0; i < stars; i++) {
    const x = hash(i * 3) * w, y = hash(i * 5 + 2) * (h - band * 0.4);
    const lit = 0.35 + 0.65 * Math.abs(Math.sin(t * (0.5 + hash(i)) + i));
    dot(ctx, x, y, 0.5 + hash(i + 9) * 0.8, `rgba(255, 255, 255, ${0.75 * lit})`);
    if (i % 11 === 0) {
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.7 * lit})`;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(x - 4 * lit, y); ctx.lineTo(x + 4 * lit, y);
      ctx.moveTo(x, y - 4 * lit); ctx.lineTo(x, y + 4 * lit);
      ctx.stroke();
    }
  }

  // Fireworks: up from the city, a round burst, sparks that droop.
  const shells = Math.round(2 + 2 * n);
  const reach = Math.min(110, h * 0.42, w * 0.25);
  for (let k = 0; k < shells; k++) {
    const turn = t / 3.4 + k / shells;
    const shot = Math.floor(turn);
    const age = turn - shot;
    const seed = shot * 7.3 + k * 31;
    const x = w * (0.62 + hash(seed) * 0.32); // clear of the name
    const y = h * (0.12 + hash(seed + 1) * 0.4);
    const c = PARTY[Math.floor(hash(seed + 2) * PARTY.length)];
    const c2 = PARTY[Math.floor(hash(seed + 3) * PARTY.length)];
    if (age < 0.2) {
      const top = h - band * 0.5 - (h - band * 0.5 - y) * (age / 0.2);
      ctx.strokeStyle = `rgba(${c}, 0.8)`;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, top + 14); ctx.stroke();
      continue;
    }
    const out = (age - 0.2) / 0.8;
    const far = 1 - (1 - out) ** 3;
    const fade = (1 - out) ** 1.1;
    dot(ctx, x, y, reach * far, `rgba(${c}, ${0.1 * fade})`);
    for (const [rays, long, color] of [[26, 1, c], [16, 0.58, c2]]) {
      for (let i = 0; i < rays; i++) {
        const a = (i / rays) * TAU;
        const d = reach * far * long;
        const droop = out * out * 16;
        const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d + droop;
        ctx.strokeStyle = `rgba(${color}, ${0.85 * fade})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(a) * d * 0.62, y + Math.sin(a) * d * 0.62 + droop * 0.5);
        ctx.lineTo(px, py);
        ctx.stroke();
        dot(ctx, px, py, 1.6, `rgba(255, 255, 255, ${fade})`);
      }
    }
  }

  // The city, windows lit.
  const u = band;
  for (const [row, fill, tall] of [[0, "#1d3a91", 0.95], [1, "#0c1d58", 0.68]]) {
    let x = -4;
    for (let i = 0; x < w; i++) {
      const wide = u * (0.26 + hash(i * 3 + row * 50) * 0.26);
      const high = u * tall * (0.45 + hash(i * 5 + row * 70) * 0.55);
      ctx.fillStyle = fill;
      ctx.fillRect(x, h - high, wide + 0.5, high);
      if (hash(i + row * 9) > 0.72) ctx.fillRect(x + wide / 2 - 0.7, h - high - u * 0.13, 1.4, u * 0.13);
      const pane = u * 0.045;
      for (let a = x + pane * 1.4; a < x + wide - pane * 1.6; a += pane * 2.2) {
        for (let b = h - high + pane * 1.8; b < h - pane; b += pane * 2.6) {
          const id = Math.round(a * 7 + b * 13) + Math.floor(t / 5 + hash(a + b)) * 3;
          if (hash(id) > 0.55) { ctx.fillStyle = `rgba(255, 214, 120, ${row ? 0.9 : 0.5})`; ctx.fillRect(a, b, pane, pane * 1.3); }
        }
      }
      x += wide;
    }
  }

  // Confetti, turning as it falls.
  const bits = Math.min(60, Math.round((w * h * n) / 5200));
  for (let i = 0; i < bits; i++) {
    ctx.save();
    ctx.translate(hash(i * 13) * w + Math.sin(t + i) * 8, fall(i, t, 26 + hash(i) * 22, h, 10));
    ctx.rotate(t * (1 + hash(i + 3)) + i);
    ctx.scale(1, Math.cos(t * 3 + i * 1.3));
    ctx.fillStyle = `rgba(${PARTY[i % 5]}, 0.8)`;
    ctx.fillRect(-2.6, -1.5, 5.2, 3);
    ctx.restore();
  }

  // Bunting along the top, swaying.
  const flags = Math.max(8, Math.round(w / 21));
  const drop = Math.min(13, u * 0.19);
  const line = (x) => 2.8 * Math.abs(Math.sin((x / w) * Math.PI * Math.max(2, Math.round(w / 230)))) + 0.5;
  for (let i = 0; i < flags; i++) {
    const a = (i / flags) * w, b = ((i + 1) / flags) * w;
    const sway = Math.sin(t * 1.6 + i * 0.7) * 1.4;
    shape(ctx, [[a + 1, line(a)], [b - 1, line(b)], [(a + b) / 2 + sway, line((a + b) / 2) + drop]], `rgb(${PARTY[i % 5]})`);
  }
  ctx.restore();
}

/* ----- Salary: coins, notes and dollar signs ----- */
function coin(ctx, x, y, size, turn, tilt = 0) {
  const flat = Math.max(0.14, Math.abs(turn));
  const oval = (dx, k, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(dx, 0, size * k * flat, size * k, 0, 0, TAU); ctx.fill(); };
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  oval(turn > 0 ? size * 0.16 : -size * 0.16, 1, "#b97a08");
  oval(0, 1, "#f2b51d");
  oval(0, 0.78, "#ffd658");
  if (flat > 0.35) {
    ctx.scale(flat, 1);
    ctx.fillStyle = "#a86a00";
    ctx.font = `800 ${size * 1.25}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("$", 0, size * 0.08);
  }
  ctx.restore();
}
// A green note w wide, its middle at the origin.
function note(ctx, w) {
  const h = w * 0.5;
  ctx.fillStyle = "#2f9a55";
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, w * 0.05); ctx.fill();
  ctx.strokeStyle = "#c9efd2";
  ctx.lineWidth = w * 0.03;
  ctx.strokeRect(-w * 0.43, -h * 0.36, w * 0.86, h * 0.72);
  dot(ctx, 0, 0, h * 0.27, "#c9efd2");
  ctx.fillStyle = "#1c6e3a";
  ctx.font = `800 ${h * 0.48}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("$", 0, h * 0.03);
}
function bundle(ctx, x, foot, wide, count) {
  const thick = wide * 0.17;
  for (let i = 0; i < count; i++) {
    const y = foot - (i + 1) * thick, dx = (hash(x + i * 3) - 0.5) * wide * 0.08;
    ctx.fillStyle = i % 2 ? "#2f9a55" : "#268548";
    ctx.beginPath(); ctx.roundRect(x + dx, y, wide, thick - 0.6, 1.5); ctx.fill();
    ctx.strokeStyle = "rgba(215, 245, 222, 0.6)";
    ctx.lineWidth = 0.6;
    ctx.beginPath(); ctx.moveTo(x + dx + 2, y + thick * 0.5); ctx.lineTo(x + dx + wide - 2, y + thick * 0.5); ctx.stroke();
    ctx.fillStyle = "#fff3c9";
    ctx.fillRect(x + dx + wide * 0.4, y, wide * 0.2, thick - 0.6);
  }
}
function stack(ctx, x, foot, size, count) {
  const thick = size * 0.4;
  for (let i = 0; i < count; i++) {
    const y = foot - i * thick, dx = (hash(x + i) - 0.5) * size * 0.2;
    ctx.fillStyle = "#c98a0c";
    ctx.beginPath(); ctx.ellipse(x + dx, y, size, size * 0.36, 0, 0, Math.PI); ctx.lineTo(x + dx - size, y - thick); ctx.lineTo(x + dx + size, y - thick); ctx.fill();
    ctx.fillStyle = i === count - 1 ? "#ffdc6a" : "#f2b51d";
    ctx.beginPath(); ctx.ellipse(x + dx, y - thick, size, size * 0.36, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = "#c98a0c";
    ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.ellipse(x + dx, y - thick, size * 0.7, size * 0.24, 0, 0, TAU); ctx.stroke();
  }
}
function drawCash(ctx, { w, h, r, band, t, n }) {
  begin(ctx, w, h);
  inside(ctx, w, h, r);
  const u = band;

  // Fine engraved waves, as on a banknote, fading in towards the right.
  const ink = ctx.createLinearGradient(w * 0.3, 0, w, 0);
  ink.addColorStop(0, "rgba(60, 120, 80, 0)");
  ink.addColorStop(1, "rgba(60, 120, 80, 0.17)");
  ctx.strokeStyle = ink;
  ctx.lineWidth = 0.7;
  for (let k = 0; k < 16; k++) {
    ctx.beginPath();
    for (let x = w * 0.3; x <= w; x += 6) {
      const y = h * 0.42 + Math.sin(x / (u * 1.5) + k * 0.2 + t * 0.12) * (k - 7.5) * u * 0.11 + (k - 7.5) * u * 0.05;
      ctx[x === w * 0.3 ? "moveTo" : "lineTo"](x, y);
    }
    ctx.stroke();
  }

  // Falling mostly on the right, clear of the name.
  const falling = Math.min(14, Math.max(4, Math.round((w * h * n) / 15000)));
  for (let i = 0; i < falling; i++) {
    const across = ((i + 1) * 0.618) % 1;
    const x = w * (0.45 + across * 0.52);
    const y = fall(i, t, i % 2 ? 17 : 26, h, 24);
    if (i % 2) {
      ctx.save();
      ctx.globalAlpha = 0.8;
      ctx.translate(x + Math.sin(t * 1.1 + i) * 14, y);
      ctx.rotate(Math.sin(t * 1.3 + i * 2) * 0.5);
      ctx.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(t * 1.7 + i)));
      note(ctx, u * 0.52);
      ctx.restore();
    } else coin(ctx, x, y, u * (0.12 + hash(i) * 0.06), Math.cos(t * 2.2 + i), 0.2);
  }

  // Two tidy piles: savings on the left, the pay on the right.
  const foot = h - u * 0.1;
  ctx.fillStyle = "rgba(90, 75, 30, 0.1)";
  for (const [x, wide] of [[u * 0.95, u * 0.75], [w - u * 1.45, u * 1.3]]) { ctx.beginPath(); ctx.ellipse(x, foot + u * 0.03, wide, u * 0.07, 0, 0, TAU); ctx.fill(); }
  stack(ctx, u * 0.55, foot, u * 0.19, 3);
  stack(ctx, u * 0.97, foot, u * 0.19, 5);
  coin(ctx, u * 1.38, foot - u * 0.14, u * 0.15, 0.95, 0.25);
  bundle(ctx, w - u * 2.5, foot, u * 0.72, 2);
  bundle(ctx, w - u * 1.72, foot, u * 0.72, 4);
  stack(ctx, w - u * 0.72, foot, u * 0.19, 6);
  stack(ctx, w - u * 0.31, foot, u * 0.19, 4);
  coin(ctx, w - u * 1.0, foot - u * 0.14, u * 0.15, 0.95, -0.2);
  for (let i = 0; i < 2; i++) {
    const turn = t * 0.5 + i * 0.37;
    const age = turn % 1, shot = Math.floor(turn);
    const x = w - u * (0.2 + hash(shot * 3 + i * 17) * 2), y = foot - u * (0.1 + hash(shot * 5 + i) * 0.35);
    const s = Math.sin(age * Math.PI) * u * 0.14;
    shape(ctx, [[x, y - s], [x + s * 0.2, y - s * 0.2], [x + s, y], [x + s * 0.2, y + s * 0.2], [x, y + s], [x - s * 0.2, y + s * 0.2], [x - s, y], [x - s * 0.2, y - s * 0.2]], "rgba(255, 255, 255, 0.95)");
  }
  ctx.restore();
}

const HOW_MUCH = { calm: 0.6, normal: 1, lively: 1.6 };
const BOLTS = { calm: { strands: 1, every: 3.4 }, normal: { strands: 2, every: 2.2 }, lively: { strands: 3, every: 1.4 } };
const DRAW = { christmas: drawChristmas, newyear: drawNewYear, cash: drawCash };

export const isScene = (animation) => animation === "lightning" || Object.hasOwn(DRAW, animation);
export function drawScene(ctx, animation, amount, box) {
  if (animation === "lightning") return drawLightning(ctx, { ...box, ...BOLTS[amount] });
  const r = Math.max(1, Math.min(box.r, box.w / 2, box.h / 2));
  DRAW[animation](ctx, { ...box, r, n: HOW_MUCH[amount] });
}
