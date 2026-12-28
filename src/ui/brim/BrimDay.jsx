import { formatTime, hoursText, minutes, shortDate } from "../../lib/date";
import Checkbox from "../Checkbox";
import Markdown from "../Markdown";
import StatusPicker from "../StatusPicker";
import { DueBadge } from "../TaskBits";

// The Brim look's day (pages/Dashboard).

// The page is a glass: what's left of the day stands in it as a flat level,
// full to the brim in the morning, and it drains as things get done.
export function BrimLevel({ left, total }) {
  const share = total ? left / total : 0;
  return (
    <div className="brim-level" aria-hidden="true" style={{ transform: `translateY(${(1 - share) * 100}%)` }}>
      {share > 0 && share < 1 && <span>{left} left</span>}
    </div>
  );
}

// Hours planned for it, from 1 to 4; one hour when it has no times.
const hours = (from, to) => (from && to ? Math.min(4, Math.max(1, (minutes(to) - minutes(from)) / 60)) : 1);

// What's left, in the order of the day: overdue, then by time, then the
// rest. Nothing but type: the longer something takes, the bigger its line.
export default function BrimDay({ late, tasks, routines, today, onToggleTask, onToggleRoutine, onStatus, onOpen }) {
  const taskLine = (t, kind) => ({
    key: `task-${t.id}`, kind, title: t.title, at: t.task_time, size: hours(t.task_time, t.task_end_time),
    toggle: () => onToggleTask(t, true), open: () => onOpen(t),
    when: hoursText(t) || (kind === "late" && !t.due_date && shortDate(t.date, today)),
    due: <DueBadge task={t} today={today} />,
    status: <StatusPicker compact value={t.status} onChange={(s) => onStatus(t, s)} />,
  });
  const day = [
    ...tasks.filter((t) => !t.completed).map((t) => taskLine(t, "task")),
    ...routines.filter((t) => !t.completed).map((t) => ({
      key: `routine-${t.id}`, kind: "routine", title: t.title, at: t["start-time"], size: hours(t["start-time"], t["end-time"]),
      toggle: () => onToggleRoutine(t, true),
      when: [t["start-time"], t["end-time"]].filter(Boolean).map(formatTime).join(" – "),
    })),
  ].sort((a, b) => (a.at || "99").localeCompare(b.at || "99"));
  const lines = [...late.filter((t) => !t.completed).map((t) => taskLine(t, "late")), ...day];

  return (
    <ul className="brim-day">
      {lines.map((t) => (
        <li key={t.key} data-task-row className={`brim-line is-${t.kind}`} style={{ "--size": t.size }}>
          <Checkbox checked={false} onChange={t.toggle} label={`Mark "${t.title}" done`} />
          <div className="brim-text">
            {t.open ? (
              <button type="button" className="brim-title task-open" onClick={t.open} aria-haspopup="dialog">
                <Markdown text={t.title} inline noLinks />
              </button>
            ) : <span className="brim-title"><Markdown text={t.title} inline /></span>}
            <span className="brim-meta">{t.when && <span>{t.when}</span>}{t.due}{t.status}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}
