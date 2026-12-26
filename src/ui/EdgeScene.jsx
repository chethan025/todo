import { useEffect, useRef } from "react";
import { drawScene } from "../lib/edgeScenes";
import { ROOM } from "../lib/lightning";

const FRAME = 1000 / 30;

// The scene behind the text of the box it's in: lightning round its edge, a
// snowy Christmas, a desert, a white throne and so on (lib/edgeScenes.js).
// Draws only while on screen; one still frame under reduced motion.
export default function EdgeScene({ animation, amount }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const box = canvas.parentElement;
    const ctx = canvas.getContext("2d");
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    // Its own moment, so two cards never move together.
    const offset = Math.random() * 1000;
    let size = null, seen = false, frame = 0, last = 0;

    const draw = (t) => size && drawScene(ctx, animation, amount, { ...size, t });
    const loop = (ms) => {
      frame = requestAnimationFrame(loop);
      if (ms - last < FRAME - 2) return;
      last = ms;
      draw(ms / 1000 + offset);
    };
    const start = () => {
      cancelAnimationFrame(frame);
      if (still.matches) draw(1.2);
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
      size = { w, h, r: parseFloat(getComputedStyle(box).borderTopLeftRadius) || 0, color, band: parseFloat(getComputedStyle(canvas).getPropertyValue("--band")) || 56 };
      start();
    };
    const sized = new ResizeObserver(measure);
    const shown = new IntersectionObserver((all) => { seen = all.at(-1).isIntersecting; start(); }); // the last is the newest: a sliding dialog reports several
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
  }, [animation, amount]);
  return <canvas ref={ref} className="event-edge" aria-hidden="true" />;
}
