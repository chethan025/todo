import { useState } from "react";
import { addDays, formatTime } from "../../lib/date";
import { taskDay } from "../../lib/api";
import Icon from "../Icon";
import Markdown from "../Markdown";

// The Neumorphism look's own parts of Today (pages/Dashboard):
// - DayDial: how much of the day is done, as a dial (a knob in a groove).
// - RoutinePads: a push-pad per routine; pressing it in ticks it.
// - WeekAhead: a key per day for the next seven days. The pressed one shows
//   its tasks below.

const R = 62;
const ROUND = 2 * Math.PI * R;

export function DayDial({ done, total, loading }) {
  const share = total ? done / total : 0;
  const text = loading ? "Loading your day" : total ? `${done} of ${total} done today` : "Nothing planned today";
  return (
    <div className="dial" role="img" aria-label={text}>
      <svg viewBox="0 0 148 148" aria-hidden="true">
        {share > 0 && (
          <circle className="dial-fill" cx="74" cy="74" r={R} style={{ strokeDasharray: `${share * ROUND} ${ROUND}` }} />
        )}
      </svg>
      <span className="dial-knob" aria-hidden="true">
        <strong>{loading ? "–" : done}</strong>
        <span>{loading ? "" : total ? `of ${total} done` : "to do"}</span>
      </span>
    </div>
  );
}

// Timed routines in order of the day, then the rest.
const byTime = (a, b) => (a["start-time"] ?? "99").localeCompare(b["start-time"] ?? "99");

export function RoutinePads({ routines, onToggle }) {
  return (
    <ul className="pads">
      {[...routines].sort(byTime).map((r) => (
        <li key={r.id}>
          <button type="button" role="checkbox" aria-checked={r.completed} className={`pad ${r.completed ? "on" : ""}`}
            onClick={() => onToggle(r, !r.completed)}>
            <span className="pad-top">
              <span className="pad-time">{formatTime(r["start-time"]) || "Any time"}</span>
              <span className="pad-light" aria-hidden="true">{r.completed && <Icon name="check" size={12} />}</span>
            </span>
            <span className="pad-title"><Markdown text={r.title} inline noLinks /></span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function WeekAhead({ tasks, today, row }) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i + 1))
    .map((date) => ({ date, tasks: tasks.filter((t) => taskDay(t, today) === date) }));
  const [picked, setPicked] = useState(null);
  // Until you press a key: the first day with something on it.
  const open = days.find((d) => d.date === picked) ?? days.find((d) => d.tasks.length) ?? days[0];
  const name = (date, opts) => new Date(`${date}T12:00:00`).toLocaleDateString(undefined, opts);

  const onKey = (e) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = days[(days.indexOf(open) + step + days.length) % days.length];
    setPicked(next.date);
    e.currentTarget.querySelector(`[data-day="${next.date}"]`)?.focus();
  };

  return (
    <>
      <div className="week-keys" role="tablist" aria-label="Day" onKeyDown={onKey}>
        {days.map((d) => (
          <button key={d.date} type="button" role="tab" id={`week-key-${d.date}`} data-day={d.date} aria-controls="week-day"
            aria-selected={d === open} tabIndex={d === open ? 0 : -1}
            aria-label={`${name(d.date, { weekday: "long", day: "numeric", month: "long" })}, ${d.tasks.length} task${d.tasks.length === 1 ? "" : "s"}`}
            className={`week-key ${d === open ? "on" : ""}`} onClick={() => setPicked(d.date)}>
            <span>{name(d.date, { weekday: "short" })}</span>
            <strong>{Number(d.date.slice(8))}</strong>
            <span className="week-lights">
              {d.tasks.slice(0, 3).map((t) => <i key={t.id} />)}
            </span>
          </button>
        ))}
      </div>
      <div id="week-day" role="tabpanel" aria-labelledby={`week-key-${open.date}`}>
        {open.tasks.length ? <ul className="list">{open.tasks.map(row)}</ul>
          : <p className="muted small today-empty">Nothing on {name(open.date, { weekday: "long" })}.</p>}
      </div>
    </>
  );
}
