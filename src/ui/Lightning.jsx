import { useEffect, useRef } from "react";
import { ROOM, drawLightning } from "../lib/lightning";

const AMOUNTS = {
  calm: { strands: 1, every: 3.4 },
  normal: { strands: 2, every: 2.2 },
  lively: { strands: 3, every: 1.4 },
};
const FRAME = 1000 / 30;

// Lightning around the edge of the box it's in, in the event type's colour.
// Draws only while on screen; one still frame under reduced motion.
export default function Lightning({ amount }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const box = canvas.parentElement;
    const ctx = canvas.getContext("2d");
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    // Its own moment, so two cards never strike together.
    const offset = Math.random() * 1000;
    let size = null, seen = false, frame = 0, last = 0;

    const draw = (ms) => size && drawLightning(ctx, { ...size, ...AMOUNTS[amount], t: ms / 1000 + offset });
    const loop = (ms) => {
      frame = requestAnimationFrame(loop);
      if (ms - last < FRAME - 2) return;
      last = ms;
      draw(ms);
    };
    const start = () => {
      cancelAnimationFrame(frame);
      if (still.matches) draw(1200);
      else if (seen) frame = requestAnimationFrame(loop);
    };
    const measure = () => {
      const w = box.offsetWidth, h = box.offsetHeight;
      if (!w || !h) return;
      const dpr = Math.min(2, devicePixelRatio || 1);
      canvas.width = Math.round((w + 2 * ROOM) * dpr);
      canvas.height = Math.round((h + 2 * ROOM) * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const color = getComputedStyle(canvas).color.match(/[\d.]+/g).slice(0, 3).join(", ");
      size = { w, h, r: parseFloat(getComputedStyle(box).borderTopLeftRadius) || 0, color };
      start();
    };
    const sized = new ResizeObserver(measure);
    const shown = new IntersectionObserver(([x]) => { seen = x.isIntersecting; start(); });
    // The type's colour, in the form where it's picked.
    const recoloured = new MutationObserver(measure);
    sized.observe(box);
    shown.observe(box);
    recoloured.observe(box, { attributes: true, attributeFilter: ["style", "class"] });
    still.addEventListener("change", start);
    return () => {
      cancelAnimationFrame(frame);
      sized.disconnect(); shown.disconnect(); recoloured.disconnect();
      still.removeEventListener("change", start);
    };
  }, [amount]);
  return <canvas ref={ref} className="event-lightning" aria-hidden="true" />;
}
