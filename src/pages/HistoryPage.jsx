import { useState } from "react";
import useLoader from "../hooks/useLoader";
import { loadHistoryPage, loadHistoryDay, loadHistoryStats } from "../lib/api";
import { formatDate, formatTime, localDate } from "../lib/date";
import TaskItem from "../ui/TaskItem";
import Progress from "../ui/Progress";
import Empty from "../ui/Empty";
import Skeleton from "../ui/Skeleton";
import LoadFailed from "../ui/LoadFailed";
import Icon from "../ui/Icon";
import Level from "../ui/brim/Level";
import WeeklySummary from "../ui/WeeklySummary";
import Markdown from "../ui/Markdown";
import ReadMore from "../ui/ReadMore";

function pct(done, total) {
  return total ? Math.round((done / total) * 100) : 0;
}

function DayDetails({ date }) {
  const logged = useLoader(() => loadHistoryDay(date), `history-day:${date}`);
  const rows = logged.data ?? [];

  if (logged.loading) return <div className="day-details"><Skeleton rows={3} /></div>;
  return (
    <div className="day-details">
      {logged.failed ? <LoadFailed loader={logged} /> : rows.length === 0 ? (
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
                    {r.note && <div className="detail-row"><Icon name="note" size={16} /><ReadMore><Markdown text={r.note} /></ReadMore></div>}
                    {r.next_day_reminder && <div className="detail-row"><Icon name="arrow" size={16} /><ReadMore><Markdown text={r.next_day_reminder} /></ReadMore></div>}
                  </div>
                )}
              </TaskItem>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default function HistoryPage() {
  const today = localDate();
  // cursors[i] = the date page i starts before (null = newest).
  const [cursors, setCursors] = useState([null]);
  const page = cursors.length - 1;
  const history = useLoader(() => loadHistoryPage(cursors[page]), `history-${cursors[page]}`);
  const { data, loading } = history;
  const stats = useLoader(() => loadHistoryStats(today), `history-stats:${today}`);
  const [open, setOpen] = useState(null);

  const days = data?.days ?? [];
  const goNext = () => { setOpen(null); setCursors((c) => [...c, days[days.length - 1].date]); };
  const goPrev = () => { setOpen(null); setCursors((c) => c.slice(0, -1)); };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <p className="eyebrow">Look back</p>
          <h1>History</h1>
          <p className="muted">What you got done this week, and how your daily routines went.</p>
        </div>
        {stats.data && (
          <div className="head-stats">
            <div><strong>{stats.data.week.pct}%</strong><span>done, last 7 days</span></div>
            <div><strong>{stats.data.month.pct}%</strong><span>done, last 30 days</span></div>
          </div>
        )}
        {stats.data?.week.days > 0 && <Level left={100 - stats.data.week.pct} total={100} label={null} />}
      </div>

      <WeeklySummary />

      <section className="card">
        <div className="panel-head">
          <h2>Routines, day by day</h2>
          <span className="muted">Page {page + 1}</span>
        </div>
        {loading ? <Skeleton rows={5} /> : history.failed ? <LoadFailed loader={history} /> : days.length === 0 ? (
          <Empty icon="history">No history yet.</Empty>
        ) : (
          <ul className="day-list">
            {days.map((d) => {
              const isOpen = open === d.date;
              return (
                <li key={d.date} className={isOpen ? "day-open" : ""}>
                  <button type="button" className={`day ${isOpen ? "active" : ""}`} aria-expanded={isOpen}
                    onClick={() => setOpen(isOpen ? null : d.date)}>
                    <span className="day-date">{formatDate(d.date)}</span>
                    <span className="day-score">{d.done}/{d.total} · {pct(d.done, d.total)}%
                      <Icon name="right" size={16} className="day-chevron" /></span>
                    <Progress value={d.done} max={d.total} />
                  </button>
                  {isOpen && <DayDetails date={d.date} />}
                </li>
              );
            })}
          </ul>
        )}
        {(page > 0 || data?.hasMore) && (
          <div className="pager">
            <button type="button" className="btn btn-ghost btn-sm" onClick={goPrev} disabled={page === 0 || loading}>
              <Icon name="left" size={16} /> Newer
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={goNext} disabled={!data?.hasMore || loading}>
              Older <Icon name="right" size={16} />
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
