import useLoader from "../hooks/useLoader";
import { loadCompletedSince } from "../lib/api";
import { addDays, formatDate, localDate, relativeDay } from "../lib/date";
import Empty from "./Empty";
import Icon from "./Icon";
import Markdown from "./Markdown";
import LoadFailed from "./LoadFailed";
import Skeleton from "./Skeleton";
import { ProjectTag } from "./TaskBits";

// What you finished over the last 7 days (tasks, project todos and
// reminders): a total, a bar per day, and the list, newest first.
export default function WeeklySummary() {
  const today = localDate();
  const from = addDays(today, -6);
  const done = useLoader(() => loadCompletedSince(from), `completed-since:${from}`);
  const items = done.data ?? [];

  const days = Array.from({ length: 7 }, (_, i) => addDays(from, i));
  const dayOf = (x) => localDate(new Date(x.completed_at));
  const perDay = days.map((d) => ({ date: d, items: items.filter((x) => dayOf(x) === d) }));
  const most = Math.max(1, ...perDay.map((d) => d.items.length));
  const best = perDay.reduce((a, b) => (b.items.length > a.items.length ? b : a), perDay[0]);

  return (
    <section className="card weekly">
      <div className="panel-head">
        <h2><Icon name="sparkle" size={18} /> This week</h2>
        <span className="muted small">{formatDate(from, { weekday: false })} – {formatDate(today, { weekday: false })}</span>
      </div>
      {done.loading ? <Skeleton rows={2} /> : done.failed ? <LoadFailed loader={done} /> : items.length === 0 ? (
        <Empty icon="check">Nothing completed in the last 7 days yet. Tick a task and it shows up here.</Empty>
      ) : (
        <>
          <p className="weekly-total">
            <strong>{items.length}</strong> thing{items.length === 1 ? "" : "s"} done
            {best.items.length > 1 && <span className="muted"> · best day {relativeDay(best.date, today)} ({best.items.length})</span>}
          </p>
          <div className="week-bars" role="img" aria-label={perDay.map((d) => `${formatDate(d.date)}: ${d.items.length}`).join(", ")}>
            {perDay.map((d) => (
              <div key={d.date} className={`week-bar ${d.date === today ? "today" : ""}`}>
                <span className="week-bar-count">{d.items.length || ""}</span>
                <span className="week-bar-fill" style={{ height: `${(d.items.length / most) * 100}%` }} />
                <span className="week-bar-day">{new Date(`${d.date}T12:00:00`).toLocaleDateString(undefined, { weekday: "narrow" })}</span>
              </div>
            ))}
          </div>
          <div className="weekly-list">
            {perDay.slice().reverse().filter((d) => d.items.length).map((d) => (
              <div key={d.date} className="group">
                <h3 className="group-title">{relativeDay(d.date, today)} <span className="count">{d.items.length}</span></h3>
                <ul className="done-list">
                  {d.items.map((x) => (
                    <li key={`${x.kind}-${x.id}`}>
                      <Icon name="check" size={14} className="done-mark" />
                      <span className="done-title"><Markdown text={x.title} inline noLinks /></span>
                      {x.kind === "reminder" ? <span className="tag">Reminder</span> : <ProjectTag project={x.project} />}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
