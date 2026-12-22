import useNow from "../hooks/useNow";
import { localDate } from "../lib/date";
import { dayBlocks } from "../lib/dayLine";
import Checkbox from "./Checkbox";
import Markdown from "./Markdown";
import StatusPicker from "./StatusPicker";
import { DueBadge } from "./TaskBits";
import Icon from "./Icon";

// The Focus look's two moments on Today:
// - NextUp: the next open task (the oldest overdue one, else the first of
//   today's), large, with its tick and a link that opens it.
// - DayLine: today's hours as one track. Tasks and routines with a
//   time sit on it as blocks (filled once ticked), in rows when they're at
//   the same time, with a live "now" marker.

export function NextUp({ task, today, onToggle, onOpen, onStatus }) {
  if (!task) {
    return (
      <section className="next-up is-clear" aria-label="Next up">
        <span className="next-clear-icon" aria-hidden="true"><Icon name="check" size={18} /></span>
        <p className="next-title">Nothing left for today</p>
      </section>
    );
  }
  return (
    <section className="next-up" aria-label="Next up">
      <Checkbox checked={false} onChange={(d) => onToggle(task, d)} label={`Mark "${task.title}" done`} />
      <div className="next-main">
        <button type="button" className="next-title task-open" onClick={() => onOpen(task)} aria-haspopup="dialog">
          <Markdown text={task.title} inline noLinks />
        </button>
        <p className="next-meta">
          <span>Next up</span>
          <DueBadge task={task} today={today} />
          {task.status && <StatusPicker value={task.status} onChange={(s) => onStatus(task, s)} />}
        </p>
      </div>
    </section>
  );
}

export function DayLine({ routines, tasks }) {
  const now = useNow(60000);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const blocks = dayBlocks(routines, tasks, localDate(now));
  const rows = Math.max(1, ...blocks.map((b) => b.row + 1));

  // The track runs from 6:00 to midnight, stretched to fit earlier or later
  // blocks and the current time.
  const from = Math.min(6 * 60, ...blocks.map((b) => Math.floor(b.start / 60) * 60), Math.floor(nowMin / 60) * 60);
  const to = 24 * 60;
  const pos = (m) => `${((Math.min(Math.max(m, from), to) - from) / (to - from)) * 100}%`;
  // Near either end, the time label lines up with the edge instead of
  // hanging past it.
  const share = (nowMin - from) / (to - from);
  const edge = share < 0.06 ? "at-start" : share > 0.94 ? "at-end" : "";
  const hours = [];
  for (let h = Math.ceil(from / 180) * 3; h * 60 <= to; h += 3) hours.push(h);

  const summary = blocks.length
    ? `Your day: ${blocks.map((b) => `${b.title}, ${b.at}${b.done ? ", done" : ""}`).join("; ")}`
    : "Your day: nothing with a time";

  return (
    <figure className="day-line" role="img" aria-label={summary}>
      <div className="day-track" style={{ "--rows": rows, "--row-height": rows === 1 ? "20px" : rows === 2 ? "14px" : "10px" }}>
        {blocks.map((b) => (
          <span key={b.id} className={`day-block ${b.done ? "done" : ""} ${b.ends && b.end <= nowMin && !b.done ? "missed" : ""}`}
            style={{ "--row": b.row, left: pos(b.start), width: `calc(${pos(b.end)} - ${pos(b.start)} - 2px)` }} title={`${b.at} ${b.title}`} />
        ))}
        <span className={`day-now ${edge}`} style={{ left: pos(nowMin) }}>
          <span className="day-now-time">{String(now.getHours()).padStart(2, "0")}:{String(now.getMinutes()).padStart(2, "0")}</span>
        </span>
      </div>
      <div className="day-hours" aria-hidden="true">
        {hours.map((h) => (
          <span key={h} style={{ left: pos(h * 60) }}>{String(h % 24).padStart(2, "0")}</span>
        ))}
      </div>
    </figure>
  );
}
