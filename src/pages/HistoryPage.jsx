import { useState } from "react";
import useLoader from "../hooks/useLoader";
import { loadHistoryDays, loadHistoryDay } from "../lib/api";
import { formatDate, formatTime } from "../lib/date";
import TaskItem from "../ui/TaskItem";
import Progress from "../ui/Progress";
import Empty from "../ui/Empty";
import Skeleton from "../ui/Skeleton";
import Icon from "../ui/Icon";

function pct(done, total) {
  return total ? Math.round((done / total) * 100) : 0;
}

function DayDetails({ date }) {
  const { data, loading } = useLoader(() => loadHistoryDay(date), date);
  const rows = data ?? [];
  const done = rows.filter((r) => r.completed).length;

  return (
    <section className="card">
      <div className="panel-head">
        <h2>{formatDate(date)}</h2>
        {!loading && <span className="pill">{done}/{rows.length} done</span>}
      </div>
      {loading ? <Skeleton rows={4} /> : rows.length === 0 ? (
        <Empty icon="history">Nothing logged for this day.</Empty>
      ) : (
        <ul className="list">
          {rows.map((r) => {
            const time = [formatTime(r.start_time), formatTime(r.end_time)].filter(Boolean).join(" – ");
            const details = r.note || r.next_day_reminder;
            return (
              <TaskItem key={r.id} title={r.title} done={r.completed} meta={time || null}
                badge={<span className={`status ${r.completed ? "ok" : ""}`}>{r.completed ? "Done" : "Missed"}</span>}>
                {details && (
                  <div className="details">
                    {r.note && <p><Icon name="note" size={16} /> {r.note}</p>}
                    {r.next_day_reminder && <p><Icon name="arrow" size={16} /> {r.next_day_reminder}</p>}
                  </div>
                )}
              </TaskItem>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export default function HistoryPage() {
  const { data, loading } = useLoader(loadHistoryDays, "history");
  const [picked, setPicked] = useState(null);

  const days = data ?? [];
  const selected = picked ?? days[0]?.date ?? null;
  const last30 = days.slice(0, 30);
  const avg30 = pct(
    last30.reduce((s, d) => s + d.done, 0),
    last30.reduce((s, d) => s + d.total, 0)
  );

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <p className="eyebrow">Look back</p>
          <h1>History</h1>
          <p className="muted">How your daily routines went, day by day.</p>
        </div>
        {!loading && days.length > 0 && (
          <div className="head-stats">
            <div><strong>{days.length}</strong><span>days logged</span></div>
            <div><strong>{avg30}%</strong><span>done, last 30 days</span></div>
          </div>
        )}
      </div>

      <div className="grid-history">
        <section className="card days">
          <h2>Days</h2>
          {loading ? <Skeleton rows={6} /> : days.length === 0 ? (
            <Empty icon="history">No history yet.</Empty>
          ) : (
            <ul className="day-list">
              {days.map((d) => (
                <li key={d.date}>
                  <button type="button" className={`day ${d.date === selected ? "active" : ""}`} onClick={() => setPicked(d.date)}>
                    <span className="day-date">{formatDate(d.date)}</span>
                    <span className="day-score">{d.done}/{d.total}</span>
                    <Progress value={d.done} max={d.total} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {selected && <DayDetails date={selected} />}
      </div>
    </div>
  );
}
