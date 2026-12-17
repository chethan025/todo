import { useState } from "react";
import useLoader from "../hooks/useLoader";
import {
  loadScheduledOn, loadUpcoming, loadProjects, taskDay,
  addScheduled, updateTask, setScheduledDone, deleteScheduled, withDone, noteCount, taskChecklist, setTaskStatus,
} from "../lib/api";
import StatusPicker from "../ui/StatusPicker";
import TaskPanel from "../ui/TaskPanel";
import { addDays, formatDate, localDate, relativeDay, taskDateText as dateText, completedText } from "../lib/date";
import TaskItem from "../ui/TaskItem";
import TaskForm from "../ui/TaskForm";
import { ProjectTag, DueBadge } from "../ui/TaskBits";
import Empty from "../ui/Empty";
import Skeleton from "../ui/Skeleton";
import Icon from "../ui/Icon";

// The date range only when it's more than one day (the day is shown already).
const rangeOnly = (t) => (t.end_date && t.end_date !== t.date ? dateText(t) : null);

const isDay = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d ?? "");

// #/scheduled/<day>/<taskId> opens that day with the task open (from search).
export default function ScheduledPage({ param, focus }) {
  const today = localDate();
  const [day, setDay] = useState(isDay(param) ? param : today);
  const [linked, setLinked] = useState(param);
  if (param !== linked) {
    setLinked(param);
    if (isDay(param)) setDay(param);
  }
  const tasks = useLoader(() => loadScheduledOn(day), `scheduled:${day}`);
  const upcoming = useLoader(() => loadUpcoming(today), `upcoming:${today}`);
  const projects = useLoader(loadProjects, "projects");

  const goTo = (d) => { if (d) setDay(d); };
  const reloadAll = () => { tasks.reload(); upcoming.reload(); };

  const toggle = async (loader, task, done) => {
    loader.setData((list) => list.map((t) => (t.id === task.id ? withDone(t, done) : t)));
    if (!(await setScheduledDone(task.id, done))) loader.reload();
  };

  const changeStatus = async (loader, task, status) => {
    loader.setData((list) => list.map((t) => (t.id === task.id ? { ...t, status } : t)));
    if (!(await setTaskStatus(task.id, status))) loader.reload();
  };

  const row = (loader) => (t) => (
    <TaskItem key={t.id} title={t.title} done={t.completed}
      completed={completedText(t.completed_at)}
      status={t.status && <StatusPicker compact value={t.status} onChange={(s) => changeStatus(loader, t, s)} />}
      tag={<ProjectTag project={t.project} />}
      checklist={taskChecklist(t)}
      meta={[rangeOnly(t), noteCount(t) && `${noteCount(t)} note${noteCount(t) === 1 ? "" : "s"}`, t.note_preview].filter(Boolean).join(" · ") || null}
      badge={!t.completed && <DueBadge task={t} />}
      onToggle={(d) => toggle(loader, t, d)} focused={loader === tasks && focus === t.id}>
      <TaskPanel task={t} projects={projects.data ?? []}
        onSave={async (v) => {
          const ok = await updateTask(t.id, v);
          if (ok) reloadAll();
          return ok;
        }}
        onDelete={async () => { if (await deleteScheduled(t.id)) reloadAll(); }}
        onNotesChanged={reloadAll} onStatusChange={(s) => changeStatus(loader, t, s)} />
    </TaskItem>
  );

  const list = tasks.data ?? [];
  // Group upcoming tasks by the day they start (or are due).
  const groups = [];
  for (const t of upcoming.data ?? []) {
    const d = taskDay(t, today);
    const g = groups.at(-1);
    if (g && g.date === d) g.items.push(t);
    else groups.push({ date: d, items: [t] });
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <p className="eyebrow">Plan ahead</p>
          <h1>Scheduled</h1>
          <p className="muted">Tasks for a day or a range of days, with or without a project.</p>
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
              <Empty icon="calendar">Nothing scheduled for {day === today ? "today" : formatDate(day)}.</Empty>
            ) : (
              <ul className="list">{list.map(row(tasks))}</ul>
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
                  <ul className="list">{g.items.map(row(upcoming))}</ul>
                </div>
              ))
            )}
          </section>
        </div>

        <section className="card side">
          <h2>New task</h2>
          <TaskForm projects={projects.data ?? []} requireDate defaultDate={day} submitLabel="Add task"
            onSubmit={async (v) => {
              const ok = await addScheduled(v);
              if (ok) reloadAll();
              return ok;
            }} />
        </section>
      </div>
    </div>
  );
}
