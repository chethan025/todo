// A squarified treemap: a box cut into tiles, each as big as its weight.
// weights: largest first. Returns { x, y, w, h } per weight, in px.
// The box is laid out WIDE times narrower than it is and stretched back, so
// tiles come out a little wider than tall, with room for a title.
const WIDE = 1.35;

// The longest side ratio in a strip of areas laid along `side`.
const worst = (areas, side) => {
  const sum = areas.reduce((a, b) => a + b, 0);
  return Math.max((side * side * areas[0]) / (sum * sum), (sum * sum) / (side * side * areas[areas.length - 1]));
};

export function treemap(weights, width, height) {
  const total = weights.reduce((a, b) => a + b, 0);
  let box = { x: 0, y: 0, w: width / WIDE, h: height };
  const areas = weights.map((v) => (v / total) * box.w * box.h);
  const rects = [];
  while (rects.length < areas.length) {
    // Fill a strip along the short side while that makes its tiles squarer.
    const side = Math.min(box.w, box.h);
    const strip = [areas[rects.length]];
    for (const a of areas.slice(rects.length + 1)) {
      if (worst([...strip, a], side) > worst(strip, side)) break;
      strip.push(a);
    }
    const sum = strip.reduce((a, b) => a + b, 0);
    const depth = sum / side;
    const down = box.w > box.h; // a column at the left, or else a row on top
    let at = 0;
    for (const a of strip) {
      const len = a / depth;
      rects.push(down ? { x: box.x, y: box.y + at, w: depth, h: len } : { x: box.x + at, y: box.y, w: len, h: depth });
      at += len;
    }
    box = down
      ? { x: box.x + depth, y: box.y, w: box.w - depth, h: box.h }
      : { x: box.x, y: box.y + depth, w: box.w, h: box.h - depth };
  }
  return rects.map((r) => ({ x: r.x * WIDE, y: r.y, w: r.w * WIDE, h: r.h }));
}
