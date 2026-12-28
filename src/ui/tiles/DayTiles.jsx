import { useLayoutEffect, useRef, useState } from "react";
import { formatTime, hoursText, minutes, shortDate } from "../../lib/date";
import { treemap } from "../../lib/treemap";
import Checkbox from "../Checkbox";
import Markdown from "../Markdown";
import StatusPicker from "../StatusPicker";
import { DueBadge } from "../TaskBits";

// The Tiles look's day (pages/Dashboard).

// How much of the day is done, as one big figure.
export function DayFigure({ done, total }) {
  const percent = total ? Math.floor((done / total) * 100) : 100;
  return (
    <p className="day-figure">
      <span aria-hidden="true">{percent}<small>%</small></span>
      <span className="sr-only">{percent}% of today done</span>
    </p>
  );
}

// The day as one bar: overdue, to do, routines and what's done, by number.
export function DayBar({ late, tasks, routines }) {
  const all = [...late, ...tasks, ...routines];
  const open = (list) => list.filter((t) => !t.completed).length;
  const parts = [
    { kind: "late", label: "Overdue", n: open(late) },
    { kind: "today", label: "To do", n: open(tasks) },
    { kind: "routine", label: "Routines", n: open(routines) },
    { kind: "done", label: "Done", n: all.length - open(all) },
  ].filter((p) => p.n > 0);
  if (parts.length === 0) return null;
  return (
    <div className="day-bar">
      <div className="day-bar-track" aria-hidden="true">
        {parts.map((p) => <span key={p.kind} className={`is-${p.kind}`} style={{ flexGrow: p.n }} />)}
      </div>
      <ul>
        {parts.map((p) => <li key={p.kind}><span className={`is-${p.kind}`} aria-hidden="true" />{p.label} {p.n}</li>)}
      </ul>
    </div>
  );
}

// Hours planned for it, from 1 to 4; one hour when it has no times.
const hours = (from, to) => (from && to ? Math.min(4, Math.max(1, (minutes(to) - minutes(from)) / 60)) : 1);

const GAP = 6;

// What's left of the day as a treemap: a tile per task and routine, bigger
// for more time planned, and half as big again when it's overdue. The title
// opens the task. The tiles move together as things get done.
export default function DayTiles({ late, tasks, routines, today, onToggleTask, onToggleRoutine, onStatus, onOpen }) {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    const measure = () => setWidth(el.clientWidth);
    measure();
    const seen = new ResizeObserver(measure);
    seen.observe(el);
    return () => seen.disconnect();
  }, []);

  const taskTile = (t, kind, times) => ({
    key: `task-${t.id}`, kind, title: t.title, weight: hours(t.task_time, t.task_end_time) * times,
    toggle: () => onToggleTask(t, true), open: () => onOpen(t),
    when: hoursText(t) || (kind === "late" && !t.due_date && shortDate(t.date, today)),
    due: <DueBadge task={t} today={today} />,
    status: <StatusPicker compact value={t.status} onChange={(s) => onStatus(t, s)} />,
  });
  const tiles = [
    ...late.filter((t) => !t.completed).map((t) => taskTile(t, "late", 1.5)),
    ...tasks.filter((t) => !t.completed).map((t) => taskTile(t, "today", 1)),
    ...routines.filter((t) => !t.completed).map((t) => ({
      key: `routine-${t.id}`, kind: "routine", title: t.title, weight: hours(t["start-time"], t["end-time"]),
      toggle: () => onToggleRoutine(t, true),
      when: [t["start-time"], t["end-time"]].filter(Boolean).map(formatTime).join(" – "),
    })),
  ].sort((a, b) => b.weight - a.weight);

  // Room for an hour: smaller on phones, where the page is narrow.
  const hour = Math.min(32000, Math.max(17500, width * 27));
  const total = tiles.reduce((sum, t) => sum + t.weight, 0);
  const height = width ? Math.max(180, (total * hour) / width) : 0;
  const rects = width ? treemap(tiles.map((t) => t.weight), width + GAP, height + GAP) : [];

  return (
    <ul ref={ref} className="day-tiles" style={{ height }}>
      {rects.map((r, i) => {
        const t = tiles[i];
        return (
          <li key={t.key} data-task-row className={`tile is-${t.kind}`}
            style={{ left: r.x, top: r.y, width: r.w - GAP, height: r.h - GAP }}>
            <div className="tile-top">
              {t.open ? (
                <button type="button" className="tile-title task-open" onClick={t.open} aria-haspopup="dialog">
                  <Markdown text={t.title} inline noLinks />
                </button>
              ) : <span className="tile-title"><Markdown text={t.title} inline /></span>}
              <Checkbox checked={false} onChange={t.toggle} label={`Mark "${t.title}" done`} />
            </div>
            <div className="tile-foot">
              <span className="tile-when">{t.when && <span>{t.when}</span>}{t.due}</span>
              {t.status}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
