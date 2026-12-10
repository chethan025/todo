import { useState } from "react";
import useLoader from "../hooks/useLoader";
import { loadScheduledOn, loadUpcoming, addScheduled, setScheduledDone, deleteScheduled } from "../lib/api";
import { addDays, formatDate, localDate, relativeDay } from "../lib/date";
import TaskItem from "../ui/TaskItem";
import Empty from "../ui/Empty";
import Skeleton from "../ui/Skeleton";
import Icon from "../ui/Icon";

function rangeText(t) {
  return t.end_date && t.end_date !== t.date
    ? `${formatDate(t.date, { weekday: false })} – ${formatDate(t.end_date, { weekday: false })}`
    : null;
}

function TaskDetails({ task, onDeleted }) {
  return (
    <div className="details">
      {rangeText(task) && <p><Icon name="calendar" size={16} /> {rangeText(task)}</p>}
      {task.note && <p><Icon name="note" size={16} /> {task.note}</p>}
      <div className="actions">
        <button type="button" className="btn btn-danger" onClick={async () => {
          if (window.confirm(`Delete "${task.title}"?`) && (await deleteScheduled(task.id))) onDeleted();
        }}>
          <Icon name="trash" size={16} /> Delete
        </button>
      </div>
    </div>
  );
}

export default function ScheduledPage() {
  const today = localDate();
  const [day, setDay] = useState(today);
  const tasks = useLoader(() => loadScheduledOn(day), day);
  const upcoming = useLoader(() => loadUpcoming(today), today);

  const [f, setF] = useState({ title: "", from: today, to: "", note: "" });
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));

  // Moving to another day also makes it the new task's default start.
  const goTo = (d) => {
    if (!d) return;
    setDay(d);
    setF((s) => ({ ...s, from: d, to: s.to && s.to < d ? "" : s.to }));
  };

  const reloadAll = () => { tasks.reload(); upcoming.reload(); };

  const toggle = async (loader, task, done) => {
    loader.setData((list) => list.map((t) => (t.id === task.id ? { ...t, completed: done } : t)));
    if (!(await setScheduledDone(task.id, done))) loader.reload();
  };

  const add = async (e) => {
    e.preventDefault();
    if (!f.title.trim() || !f.from) return;
    const end = f.to || f.from;
    if (end < f.from) {
      window.dispatchEvent(new CustomEvent("app:toast", { detail: "The end date can't be before the start date." }));
      return;
    }
    if (await addScheduled({ title: f.title.trim(), date: f.from, end_date: end, note: f.note.trim() })) {
      setF((s) => ({ ...s, title: "", to: "", note: "" }));
      reloadAll();
    }
  };

  const list = tasks.data ?? [];
  // Group upcoming tasks by start date.
  const groups = [];
  for (const t of upcoming.data ?? []) {
    const g = groups.at(-1);
    if (g && g.date === t.date) g.items.push(t);
    else groups.push({ date: t.date, items: [t] });
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <p className="eyebrow">Plan ahead</p>
          <h1>Scheduled</h1>
          <p className="muted">Tasks for a day or a range of days. A task shows on every day it covers.</p>
        </div>
      </div>

      <div className="grid-main">
        <div className="stack">
          <section className="card">
            <div className="day-nav">
              <button type="button" className="icon-btn" aria-label="Previous day" onClick={() => goTo(addDays(day, -1))}>
                <Icon name="left" />
              </button>
              <div className="day-nav-center">
                <h2>{relativeDay(day, today)}</h2>
                <label className="day-picker">
                  <span>{formatDate(day)}</span>
                  <input type="date" value={day} onChange={(e) => goTo(e.target.value)} aria-label="Pick a day" />
                </label>
              </div>
              <button type="button" className="icon-btn" aria-label="Next day" onClick={() => goTo(addDays(day, 1))}>
                <Icon name="right" />
              </button>
            </div>
            {day !== today && (
              <button type="button" className="btn btn-ghost btn-sm back-today" onClick={() => goTo(today)}>Back to today</button>
            )}

            {tasks.loading ? <Skeleton rows={3} /> : list.length === 0 ? (
              <Empty icon="calendar">Nothing scheduled for {relativeDay(day, today).toLowerCase() === "today" ? "today" : formatDate(day)}.</Empty>
            ) : (
              <ul className="list">
                {list.map((t) => (
                  <TaskItem key={t.id} title={t.title} done={t.completed}
                    meta={rangeText(t) ?? t.note}
                    onToggle={(d) => toggle(tasks, t, d)}>
                    <TaskDetails task={t} onDeleted={reloadAll} />
                  </TaskItem>
                ))}
              </ul>
            )}
          </section>

          <section className="card">
            <h2>Upcoming</h2>
            {upcoming.loading ? <Skeleton rows={2} /> : groups.length === 0 ? (
              <Empty icon="clock">Nothing planned after today.</Empty>
            ) : (
              groups.map((g) => (
                <div key={g.date} className="group">
                  <h3 className="group-title">{relativeDay(g.date, today)}</h3>
                  <ul className="list">
                    {g.items.map((t) => (
                      <TaskItem key={t.id} title={t.title} done={t.completed}
                        meta={rangeText(t) ?? t.note}
                        onToggle={(d) => toggle(upcoming, t, d)}>
                        <TaskDetails task={t} onDeleted={reloadAll} />
                      </TaskItem>
                    ))}
                  </ul>
                </div>
              ))
            )}
          </section>
        </div>

        <section className="card side">
          <h2>New task</h2>
          <form className="form" onSubmit={add}>
            <label className="field">Title<input value={f.title} onChange={set("title")} placeholder="e.g. Dentist appointment" /></label>
            <div className="row-2">
              <label className="field">From
                <input type="date" value={f.from} onChange={(e) => {
                  const from = e.target.value;
                  setF((s) => ({ ...s, from, to: s.to && s.to < from ? "" : s.to }));
                }} />
              </label>
              <label className="field"><span>To <span className="optional">optional</span></span>
                <input type="date" value={f.to} min={f.from || undefined} onChange={set("to")} />
              </label>
            </div>
            <label className="field">Note<textarea rows={2} value={f.note} onChange={set("note")} placeholder="Details (optional)" /></label>
            <button className="btn btn-primary btn-block" disabled={!f.title.trim() || !f.from}>
              <Icon name="plus" size={18} /> Add task
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
