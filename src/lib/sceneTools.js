// What the scenes behind event cards are drawn with.
import { ROOM, hash } from "./lightning";

export const TAU = Math.PI * 2;

export function begin(ctx, w, h) {
  ctx.clearRect(0, 0, w + 2 * ROOM, h + 2 * ROOM);
  ctx.save();
  ctx.translate(ROOM, ROOM);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
}
export function inside(ctx, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, r);
  ctx.clip();
}
export function dot(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}
export function shape(ctx, points, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
}
// Falling from above the box to below it, over and over.
export const fall = (i, t, speed, h, room) => ((hash(i + 20) + (t * speed) / (h + 2 * room)) % 1) * (h + 2 * room) - room;
