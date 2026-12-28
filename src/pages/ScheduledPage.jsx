import { useState } from "react";
import useLoader from "../hooks/useLoader";
import {
  loadScheduledOn, loadUpcoming, loadOverdue, loadUndated, loadCompletedOn, loadProjects,
} from "../lib/api";
import { addTask, pickStatus, tickTask } from "../lib/changes";
import { addDays, formatDate, localDate, relativeDay } from "../lib/date";
import { daySummary } from "../lib/day";
import { taskDay } from "../lib/taskDates";
import TaskRow from "../ui/TaskRow";
import TaskForm from "../ui/TaskForm";
import TaskEditor from "../ui/TaskEditor";
import Modal from "../ui/Modal";
import QuickAdd, { Fab } from "../ui/QuickAdd";
import Empty, { Examples } from "../ui/Empty";
import Skeleton from "../ui/Skeleton";
import LoadFailed from "../ui/LoadFailed";
import Icon from "../ui/Icon";
import Level from "../ui/brim/Level";

const isDay = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d ?? "");

const EXAMPLES = ["Plan the week", "Grocery run", "Pay bills"];

// #/scheduled/<day>/<taskId> opens that day with the task open (from search);
// #/scheduled/undated/<taskId> one without a day (taskLink in lib/taskDates.js).
export default function ScheduledPage({ param, focus }) {
  const today = localDate();
  const [day, setDay] = useState(isDay(param) ? param : today);
  const [linked, setLinked] = useState(param);
  // The task open in the editor (from search: the one in the URL).
  const [openId, setOpenId] = useState(focus);
  const [creating, setCreating] = useState(null); // the new-task form's starting values
  if (param !== linked) {
    setLinked(param);
    if (isDay(param)) setDay(param);
    if (focus) setOpenId(focus);
  }
  const tasks = useLoader(() => loadScheduledOn(day), `scheduled:${day}`);
  const overdue = useLoader(() => loadOverdue(today), `overdue:${today}`);
  const upcoming = useLoader(() => loadUpcoming(today), `upcoming:${today}`);
  const finished = useLoader(() => loadCompletedOn(day), `completed-on:${day}`);
  const undated = useLoader(loadUndated, "undated");
  const [showDone, setShowDone] = useState(true);
  const projects = useLoader(loadProjects, "projects");

  const goTo = (d) => { if (d) setDay(d); };
  const all = [...(tasks.data ?? []), ...(overdue.data ?? []), ...(upcoming.data ?? []), ...(finished.data ?? []), ...(undated.data ?? [])];
  const opened = openId && all.find((t) => t.id === openId);

  const row = (t) => (
    <TaskRow key={t.id} task={t} today={today} focused={focus === t.id}
      onToggle={(d) => tickTask(t, d)} onStatus={(s) => pickStatus(t, s)} onOpen={() => setOpenId(t.id)} />
  );

  const dayTasks = tasks.data ?? [];
  // Overdue tasks show at the top of today (not those already listed today).
  // Then what's open, and what's done: this day's, and any task ticked off
  // on this day, e.g. an overdue one, in a group of their own.
  const { late, open: list, doneTasks: done, left, total } = daySummary({
    tasks: dayTasks, overdue: day === today ? overdue.data ?? [] : [], finished: finished.data ?? [],
  });
  const noDate = (undated.data ?? []).filter((t) => !t.completed);
  // Group upcoming tasks by the day they start (or are due).
  const groups = [];
  for (const t of upcoming.data ?? []) {
    const d = taskDay(t, today);
    const g = groups.at(-1);
    if (g && g.date === d) g.items.push(t);
    else groups.push({ date: d, items: [t] });
  }

  const quickAdd = (title) => addTask({ title, date: day });

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <p className="eyebrow">Plan ahead</p>
          <h1>Scheduled</h1>
          <p className="muted">Tasks with a start or due date, with or without a project.</p>
        </div>
        {tasks.data && <Level left={left} total={total} />}
      </div>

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

        <QuickAdd placeholder={`Add a task for ${day === today ? "today" : formatDate(day, { weekday: false })}…`}
          onAdd={quickAdd} onDetails={(title) => setCreating({ title, date: day })} />

        {day === today && overdue.failed && <LoadFailed loader={overdue} />}
        {late.length > 0 && (
          <div className="group overdue-group">
            <h3 className="group-title"><Icon name="flag" size={13} /> Overdue <span className="count">{late.length}</span></h3>
            <ul className="list">{late.map(row)}</ul>
          </div>
        )}

        {tasks.loading ? <Skeleton rows={3} /> : tasks.failed ? <LoadFailed loader={tasks} /> : list.length === 0 ? (
          late.length > 0 ? null : done.length > 0 ? (
            <p className="muted small">All done for {day === today ? "today" : formatDate(day)}.</p>
          ) : (
            <Empty icon="calendar">
              Nothing scheduled for {day === today ? "today" : formatDate(day)}.
              <Examples items={EXAMPLES} onPick={quickAdd} />
            </Empty>
          )
        ) : (
          <div className="group">
            {late.length > 0 && <h3 className="group-title">{relativeDay(day, today)}</h3>}
            <ul className="list">{list.map(row)}</ul>
          </div>
        )}

        {done.length > 0 && (
          <div className="group done-group">
            <button type="button" className="group-title group-toggle" aria-expanded={showDone} onClick={() => setShowDone((s) => !s)}>
              <Icon name="check" size={13} /> Completed <span className="count">{done.length}</span>
              <Icon name="down" size={13} className="group-chevron" />
            </button>
            {showDone && <ul className="list">{done.map(row)}</ul>}
          </div>
        )}
      </section>

      <section className="card">
        <h2>Upcoming</h2>
        {upcoming.loading ? <Skeleton rows={2} /> : upcoming.failed ? <LoadFailed loader={upcoming} /> : groups.length === 0 ? (
          <Empty icon="clock">Nothing planned after today.</Empty>
        ) : (
          groups.map((g) => (
            <div key={g.date} className="group">
              <h3 className="group-title">{relativeDay(g.date, today)}</h3>
              <ul className="list">{g.items.map(row)}</ul>
            </div>
          ))
        )}
      </section>

      {noDate.length > 0 && (
        <section className="card">
          <h2>No date <span className="count">{noDate.length}</span></h2>
          <ul className="list">{noDate.map(row)}</ul>
        </section>
      )}

      <Fab label="New task" onClick={() => setCreating({ date: day })} />

      {creating && (
        <Modal title="New task" onClose={() => setCreating(null)}>
          <TaskForm initial={creating} projects={projects.data ?? []} requireDate submitLabel="Add task"
            onCancel={() => setCreating(null)}
            onSubmit={addTask} />
        </Modal>
      )}

      {opened && (
        <TaskEditor key={opened.id} task={opened} projects={projects.data ?? []} onClose={() => setOpenId(null)} />
      )}
    </div>
  );
}
