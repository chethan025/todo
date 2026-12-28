import { useEffect, useState } from "react";
import useLoader from "../../hooks/useLoader";
import { loadDaily, loadOverdue, loadScheduledOn } from "../../lib/api";
import { localDate } from "../../lib/date";
import useLook, { themeOf } from "../../lib/look";

// The Brim look's level: a flat block of colour as high as what's left of
// the page's work, which drains as things get done. In Lines it stands behind
// the whole page; in Bento it fills the page's first card, so render it inside
// that card. Nothing in the other looks.

// How far the last one had drained, so the next page starts from there.
let last = 100;

export default function Level({ left, total, label = `${left} left` }) {
  const brim = themeOf(useLook()) === "brim";
  const [from] = useState(() => last);
  const drained = total > 0 ? 100 - (left / total) * 100 : 100;
  useEffect(() => { if (brim) last = drained; }, [brim, drained]);
  if (!brim) return null;
  return (
    <div className="brim-level" aria-hidden="true" style={{ "--from": `${from}%`, "--drained": `${drained}%` }}>
      <div />
      {label && left > 0 && <p><span>{label}</span></p>}
    </div>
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
