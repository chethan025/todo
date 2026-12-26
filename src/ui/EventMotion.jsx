import { memo, useEffect, useRef } from "react";
import { isScene } from "../lib/edgeScenes";
import { useEventMotion } from "../lib/eventTypes";
import EdgeScene from "./EdgeScene";
import "../styles/event-types.css";

// What moves on an event's card (its type's animation), behind the text.
// How each kind moves is in styles/event-types.css. Stops while the card is
// off screen; switched off in the Event types dialog.
const SHAPES = {
  balloons: "M12 2c4 0 6.5 3 6.5 7 0 4.5-3.5 8-5.7 8.7l.7 1.3h-3l.7-1.3C9 17 5.5 13.5 5.5 9c0-4 2.5-7 6.5-7z",
  confetti: "M5 7h14v10H5z",
  hearts: "M12 20.5S3 15 3 8.8A4.8 4.8 0 0 1 12 6.5a4.8 4.8 0 0 1 9 2.3C21 15 12 20.5 12 20.5z",
  petals: "M12 2c5 4 7 8 5.5 13-1 3.5-3 6-5.5 7-2.5-1-4.5-3.5-5.5-7C5 10 7 6 12 2z",
  fireworks: "M11.3 1h1.4v6h-1.4zM11.3 17h1.4v6h-1.4zM1 11.3h6v1.4H1zM17 11.3h6v1.4h-6zM4.7 3.7l4.2 4.2-1 1-4.2-4.2zM16.1 15.1l4.2 4.2-1 1-4.2-4.2zM19.3 3.7l1 1-4.2 4.2-1-1zM7.9 15.1l1 1-4.2 4.2-1-1z",
  snow: "M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14z",
  planes: "M22 12c0-1-1.5-1.5-3-1.5h-4.5L9.5 3H7l2.5 7.5H5L3 8H1.5l1 4-1 4H3l2-2.5h4.5L7 21h2.5l5-7.5H19c1.5 0 3-.5 3-1.5z",
  notes: "M9 3l11-2v14.5a3.5 3.5 0 1 1-2-3.2V6l-7 1.3v11.2a3.5 3.5 0 1 1-2-3.2z",
  stars: "M12 1l2.6 8.4L23 12l-8.4 2.6L12 23l-2.6-8.4L1 12l8.4-2.6z",
};
const COUNT = { calm: 6, normal: 11, lively: 20 };
// Fewer of the big ones.
const SHARE = { planes: 0.35, fireworks: 0.5, balloons: 0.75, confetti: 1.4, snow: 1.4 };

// Spread evenly but not in order, and the same on every draw.
const spread = (i, step) => ((i + 1) * step) % 1;

export default memo(function EventMotion({ animation, amount }) {
  const ref = useRef(null);
  const on = useEventMotion();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const seen = new IntersectionObserver((all) => el.classList.toggle("is-off", !all.at(-1).isIntersecting));
    seen.observe(el);
    return () => seen.disconnect();
  }, [on]);
  if (!on) return null;
  if (isScene(animation)) return <EdgeScene animation={animation} amount={amount} />;

  const n = animation === "glow" ? 0 : Math.max(2, Math.round(COUNT[amount] * (SHARE[animation] ?? 1)));
  return (
    <span ref={ref} className={`event-motion is-${animation} is-${amount}`} aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <svg key={i} viewBox="0 0 24 24" className={`bit-${i % 4}`} style={{
          "--x": `${(spread(i, 0.618) * 100).toFixed(1)}%`,
          "--y": `${(spread(i, 0.382) * 80 + 10).toFixed(1)}%`,
          "--wait": spread(i, 0.755).toFixed(3),
          "--size": (0.7 + spread(i, 0.427) * 0.6).toFixed(2),
        }}>
          <path d={SHAPES[animation]} />
        </svg>
      ))}
    </span>
  );
});
