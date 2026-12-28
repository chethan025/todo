import { useEffect, useRef, useState } from "react";
import useLoader from "../../hooks/useLoader";
import { loadDaily, loadOverdue, loadScheduledOn } from "../../lib/api";
import { localDate } from "../../lib/date";
import useLook, { themeOf } from "../../lib/look";

// The Brim look's level: a flat block of colour as high as what's left of
// the page's work, which drains as things get done. In Lines it stands behind
// the whole page; in Bento it fills the page's first card, so render it inside
// that card. Nothing in the other looks.

// How far the last one had drained, so the next page starts from there.
let last = 1;

// Ticking or unticking stirs the waves: they run several times faster and stand
// taller, then calm down over about four seconds. More ticks in a row stir
// them further. With reduced motion there are no waves to stir.
function stir(el, state) {
  const waves = el.getAnimations({ subtree: true }).filter((a) => a.animationName?.startsWith("wave-"));
  if (!waves.length) return;
  el.animate({ transform: ["none", "scaleY(1.9)", "none"], offset: [0, 0.15, 1] }, { duration: 2200, easing: "ease-out" });
  cancelAnimationFrame(state.frame);
  state.speed = Math.min((state.speed ?? 1) + 6, 12);
  let then = performance.now();
  const calm = (now) => {
    state.speed = 1 + (state.speed - 1) * Math.exp((then - now) / 900);
    then = now;
    if (state.speed < 1.03) state.speed = 1;
    waves.forEach((a) => { a.playbackRate = state.speed; });
    if (state.speed > 1) state.frame = requestAnimationFrame(calm);
  };
  state.frame = requestAnimationFrame(calm);
}

export default function Level({ left, total, label = `${left} left` }) {
  const brim = themeOf(useLook()) === "brim";
  const [from] = useState(() => last);
  const drained = total > 0 ? 1 - left / total : 1;
  useEffect(() => { if (brim) last = drained; }, [brim, drained]);
  const waves = useRef(null);
  const state = useRef({ drained });
  useEffect(() => {
    const s = state.current;
    // Not for the steady trickle of a countdown (Events).
    if (waves.current && Math.abs(drained - s.drained) > 0.004) stir(waves.current, s);
    s.drained = drained;
  }, [drained]);
  useEffect(() => { const s = state.current; return () => cancelAnimationFrame(s.frame); }, []);
  if (!brim) return null;
  return (
    <div className={`brim-level tide-${left % 2} ${left > 0 ? "" : "is-empty"}`} aria-hidden="true" style={{ "--from": from, "--drained": drained }}>
      <div><div className="brim-waves" ref={waves}><i /><i /></div></div>
      {label && left > 0 && <p><span>{label}</span></p>}
    </div>
  );
}

// A date's own level in Bento's calendar: its tasks (`items` are that day's).
export function DateLevel({ items }) {
  const bento = useLook().startsWith("brim-");
  const tasks = items.filter((i) => i.kind === "task");
  if (!bento || tasks.length === 0) return null;
  return (
    <span className="brim-date" aria-hidden="true">
      <span style={{ "--drained": tasks.filter((i) => i.done).length / tasks.length }} />
    </span>
  );
}

function Today() {
  const today = localDate();
  const routines = useLoader(() => loadDaily(today), `daily:${today}`).data;
  const tasks = useLoader(() => loadScheduledOn(today), `scheduled:${today}`).data;
  const overdue = useLoader(() => loadOverdue(today), `overdue:${today}`).data;
  if (!routines || !tasks || !overdue) return null;
  const day = [...routines, ...tasks, ...overdue.filter((t) => !tasks.some((x) => x.id === t.id))];
  const left = day.filter((t) => !t.completed).length;
  return <Level left={left} total={day.length} label={`${left} left today`} />;
}

// For pages with nothing of their own to finish: today's.
export function TodayLevel() {
  return themeOf(useLook()) === "brim" ? <Today /> : null;
}
