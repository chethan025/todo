import useLoader from "../hooks/useLoader";
import { loadCompletedSince } from "../lib/api";
import { addDays, formatDate, localDate } from "../lib/date";

// Tasks at a glance (the first widget on Today in the Glass look): how many
// you finished in the last 7 days, with a bar per day, how many are open and
// how many are overdue. Tasks only: no reminders or routines.
// - totals: { tasks, tasksDone } (loadTaskTotals); the week loads again when
//   tasksDone changes, so a tick shows here too
export default function TaskStats({ totals, overdue }) {
  const today = localDate();
  const from = addDays(today, -6);
  const week = useLoader(async () => (totals ? loadCompletedSince(from) : null), `task-stats:${from}:${totals?.tasksDone}`);
  const ready = week.data != null;
  const doneOn = (week.data ?? []).filter((x) => x.kind === "task").map((x) => localDate(new Date(x.completed_at)));
  const days = Array.from({ length: 7 }, (_, i) => addDays(from, i))
    .map((date) => ({ date, count: doneOn.filter((d) => d === date).length }));
  const most = Math.max(1, ...days.map((d) => d.count));
  const total = days.reduce((sum, d) => sum + d.count, 0);

  return (
    <section className="task-stats" aria-labelledby="task-stats-title">
      <div className="task-stats-head">
        <h2 className="widget-title" id="task-stats-title">Tasks</h2>
        <a className="link" href="#/history">History</a>
      </div>
      <dl className="task-figures">
        <div className="lead"><dt>Done in 7 days</dt><dd>{ready ? total : "–"}</dd></div>
        <div><dt>Open</dt><dd>{totals ? totals.tasks - totals.tasksDone : "–"}</dd></div>
        <div className={overdue ? "late" : ""}><dt>Overdue</dt><dd>{overdue ?? "–"}</dd></div>
      </dl>
      <ul className="task-week" aria-label="Tasks done per day">
        {days.map((d) => (
          <li key={d.date} className={d.date === today ? "today" : ""} title={`${formatDate(d.date)}: ${d.count} done`}>
            <span className="task-week-count">{d.count || ""}</span>
            <span className="task-week-bar" style={{ height: `${(d.count / most) * 100}%` }} />
            <span className="task-week-day" aria-hidden="true">{new Date(`${d.date}T12:00:00`).toLocaleDateString(undefined, { weekday: "narrow" })}</span>
            <span className="sr-only">{formatDate(d.date)}: {d.count} done</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
