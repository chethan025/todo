// Lightning that runs around the edge of a card, drawn on a canvas that
// reaches ROOM px past the card on every side (ui/EdgeScene.jsx).
export const ROOM = 16;

// A repeatable random number from 0 to 1.
export const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// The point `d` px along a rounded box's edge, clockwise from its top left,
// with the direction that leads out of the box: [x, y, outX, outY].
export function edge(w, h, r) {
  const arc = (Math.PI / 2) * r;
  const sides = [w - 2 * r, h - 2 * r, w - 2 * r, h - 2 * r];
  const starts = [[r, 0, 1, 0], [w, r, 0, 1], [w - r, h, -1, 0], [0, h - r, 0, -1]];
  const corners = [[w - r, r], [w - r, h - r], [r, h - r], [r, r]];
  const length = 2 * (w + h) - 8 * r + 4 * arc;
  const at = (d) => {
    d = ((d % length) + length) % length;
    for (let i = 0; i < 4; i++) {
      if (d < sides[i]) {
        const [x, y, dx, dy] = starts[i];
        return [x + dx * d, y + dy * d, dy, -dx];
      }
      d -= sides[i];
      if (d < arc) {
        const a = -Math.PI / 2 + (i * Math.PI) / 2 + d / r;
        return [corners[i][0] + Math.cos(a) * r, corners[i][1] + Math.sin(a) * r, Math.cos(a), Math.sin(a)];
      }
      d -= arc;
    }
    return [r, 0, 0, -1];
  };
  return { length, at };
}

// `color`: "r, g, b". `strands`: how many currents run round the edge;
// `every`: seconds between the bigger bolts.
export function drawLightning(ctx, { w, h, r, color, t, strands, every }) {
  const { length, at } = edge(w, h, Math.max(1, Math.min(r, w / 2, h / 2)));
  const pale = "226, 255, 236";
  ctx.clearRect(0, 0, w + 2 * ROOM, h + 2 * ROOM);
  ctx.save();
  ctx.translate(ROOM, ROOM);
  ctx.globalCompositeOperation = "lighter";
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  // Wide and faint, then narrow and pale: a glow without a blur.
  const stroke = (points, width, alpha, closed) => {
    if (alpha <= 0) return;
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    if (closed) ctx.closePath();
    for (const [k, a, c] of [[9, 0.07, color], [5, 0.14, color], [2.2, 0.6, color], [0.8, 0.95, pale]]) {
      ctx.lineWidth = k * width;
      ctx.strokeStyle = `rgba(${c}, ${a * alpha})`;
      ctx.stroke();
    }
  };

  // The currents: jagged, always there, brighter where a pulse passes.
  const steps = Math.max(24, Math.round(length / 11));
  for (let s = 0; s < strands; s++) {
    const beat = t * 7 + s * 0.5;
    const tick = Math.floor(beat);
    const mix = beat - tick;
    const points = Array.from({ length: steps }, (_, i) => {
      const [x, y, ox, oy] = at((i / steps) * length);
      const jag = (k) => hash(i + k * 91.7 + s * 517) * 2 - 1;
      const off = (jag(tick) * (1 - mix) + jag(tick + 1) * mix) * 4.2 + Math.sin(i * 0.35 + t * 2.1 + s * 2) * 1.8;
      return [x + ox * off, y + oy * off];
    });
    stroke(points, 0.8, 0.34, true);
    const span = Math.round(steps * 0.3);
    const head = Math.floor((((t * (s % 2 ? -0.13 : 0.17) + s * 0.4) % 1) + 1) * steps);
    for (const part of [1, 0.6, 0.3]) {
      const n = Math.max(2, Math.round(span * part));
      stroke(Array.from({ length: n }, (_, i) => points[(head + i + Math.round((span - n) / 2)) % steps]), 1.1, 0.4);
    }
  }

  // The bolts: a stretch of edge that leaps, forks, and fades.
  for (let b = 0; b < 2; b++) {
    const turn = t / every + b * 0.5;
    const n = Math.floor(turn);
    const age = (turn - n) * every;
    const life = 0.55;
    if (age > life) continue;
    const seed = n * 13.7 + b * 71;
    const from = hash(seed) * length;
    const long = 70 + hash(seed + 1) * 110;
    const shake = Math.floor(age * 14);
    const alpha = Math.min(1, age * 12) * (1 - age / life);
    const count = Math.round(long / 9);
    const points = Array.from({ length: count + 1 }, (_, i) => {
      const [x, y, ox, oy] = at(from + (i / count) * long);
      const off = (hash(seed + i * 3.1 + shake * 17) * 2 - 1) * 9 * Math.sin((i / count) * Math.PI);
      return [x + ox * off, y + oy * off, ox, oy];
    });
    stroke(points, 1.6, alpha);
    for (let f = 0; f < 3; f++) {
      const [x, y, ox, oy] = points[1 + Math.floor(hash(seed + f * 5 + 2) * (count - 1))];
      const side = f % 3 === 0 ? 1 : -1; // one out of the card, two into it
      const reach = side > 0 ? 3.5 : 9;
      let px = x, py = y;
      const fork = [[px, py]];
      for (let i = 0; i < 4; i++) {
        const slide = (hash(seed + f * 11 + i * 7 + shake * 3) * 2 - 1) * 9;
        px += ox * side * reach - oy * slide;
        py += oy * side * reach + ox * slide;
        fork.push([px, py]);
      }
      stroke(fork, 0.9, alpha * 0.75);
    }
  }

  // Sparks thrown off the edge.
  for (let i = 0; i < strands * 7; i++) {
    const turn = t * (0.35 + hash(i) * 0.3) + hash(i + 40);
    const n = Math.floor(turn);
    const age = turn - n;
    const [x, y, ox, oy] = at(hash(i * 9 + n * 3.3) * length);
    const go = (hash(i + n) > 0.5 ? 1 : -1.6) * age * 11;
    ctx.fillStyle = `rgba(${i % 3 ? color : pale}, ${0.8 * (1 - age)})`;
    ctx.beginPath();
    ctx.arc(x + ox * go, y + oy * go - age * 5, 1.5 * (1 - age * 0.6), 0, 7);
    ctx.fill();
  }
  ctx.restore();
}
