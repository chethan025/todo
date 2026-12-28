import { useState } from "react";
import useLoader from "../hooks/useLoader";
import {
  loadScheduledOn, loadUpcoming, loadOverdue, loadCompletedOn, loadProjects, taskDay,
  addScheduled, setScheduledDone, deleteScheduled, withDone, withStatus, setTaskStatus,
} from "../lib/api";
import { addDays, formatDate, localDate, relativeDay } from "../lib/date";
import TaskRow from "../ui/TaskRow";
import TaskForm from "../ui/TaskForm";
import TaskEditor from "../ui/TaskEditor";
import Modal from "../ui/Modal";
import QuickAdd, { Fab } from "../ui/QuickAdd";
import Empty, { Examples } from "../ui/Empty";
import Skeleton from "../ui/Skeleton";
import Icon from "../ui/Icon";
import Level from "../ui/brim/Level";

const isDay = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d ?? "");

const EXAMPLES = ["Plan the week", "Grocery run", "Pay bills"];

// #/scheduled/<day>/<taskId> opens that day with the task open (from search).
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
  const [showDone, setShowDone] = useState(true);
  const projects = useLoader(loadProjects, "projects");

  const goTo = (d) => { if (d) setDay(d); };
  const loaders = [tasks, overdue, upcoming, finished];
  const reloadAll = () => loaders.forEach((l) => l.reload());
  const patchAll = (id, update) => loaders.forEach((l) => l.setData((list) => list?.map((t) => (t.id === id ? update(t) : t))));

  const toggle = async (task, done) => {
    patchAll(task.id, (t) => withDone(t, done));
    if (await setScheduledDone(task, done)) { overdue.reload(); finished.reload(); }
    else reloadAll();
  };
  const changeStatus = async (task, status) => {
    patchAll(task.id, (t) => withStatus(t, status));
    if (!(await setTaskStatus(task, status))) reloadAll();
  };

  const all = [...(tasks.data ?? []), ...(overdue.data ?? []), ...(upcoming.data ?? []), ...(finished.data ?? [])];
  const opened = openId && all.find((t) => t.id === openId);

  const row = (t) => (
    <TaskRow key={t.id} task={t} today={today} focused={focus === t.id}
      onToggle={(d) => toggle(t, d)} onStatus={(s) => changeStatus(t, s)} onOpen={() => setOpenId(t.id)} />
  );

  const dayTasks = tasks.data ?? [];
  // Open tasks first; completed ones (this day's, and any task ticked off
  // on this day, e.g. an overdue one) in their own group below.
  const list = dayTasks.filter((t) => !t.completed);
  const done = [
    ...dayTasks.filter((t) => t.completed),
    ...(finished.data ?? []).filter((t) => t.completed && !dayTasks.some((x) => x.id === t.id)),
  ];
  // Overdue tasks show at the top of today (not those already listed today).
  const late = day === today ? (overdue.data ?? []).filter((t) => !dayTasks.some((x) => x.id === t.id)) : [];
  // What the day still holds and what's done of it, for the level (Brim).
  const lateDone = late.filter((t) => t.completed && !done.some((x) => x.id === t.id)).length;
  const dayLeft = list.length + late.filter((t) => !t.completed).length;
  // Group upcoming tasks by the day they start (or are due).
  const groups = [];
  for (const t of upcoming.data ?? []) {
    const d = taskDay(t, today);
    const g = groups.at(-1);
    if (g && g.date === d) g.items.push(t);
    else groups.push({ date: d, items: [t] });
  }

  const quickAdd = async (title) => {
    const ok = await addScheduled({ title, date: day });
    if (ok) reloadAll();
    return ok;
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <p className="eyebrow">Plan ahead</p>
          <h1>Scheduled</h1>
          <p className="muted">Tasks with a start or due date, with or without a project.</p>
        </div>
        {tasks.data && <Level left={dayLeft} total={dayLeft + lateDone + done.length} />}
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

        {late.length > 0 && (
          <div className="group overdue-group">
            <h3 className="group-title"><Icon name="flag" size={13} /> Overdue <span className="count">{late.length}</span></h3>
            <ul className="list">{late.map(row)}</ul>
          </div>
        )}

        {tasks.loading ? <Skeleton rows={3} /> : list.length === 0 ? (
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
        {upcoming.loading ? <Skeleton rows={2} /> : groups.length === 0 ? (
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

      <Fab label="New task" onClick={() => setCreating({ date: day })} />

      {creating && (
        <Modal title="New task" onClose={() => setCreating(null)}>
          <TaskForm initial={creating} projects={projects.data ?? []} requireDate submitLabel="Add task"
            onCancel={() => setCreating(null)}
            onSubmit={async (v) => {
              const ok = await addScheduled(v);
              if (ok) reloadAll();
              return ok;
            }} />
        </Modal>
      )}

      {opened && (
        <TaskEditor key={opened.id} task={opened} projects={projects.data ?? []}
          onClose={() => setOpenId(null)} onChanged={reloadAll}
          onToggle={toggle}
          onDelete={async () => { if (await deleteScheduled(opened.id)) reloadAll(); }} />
      )}
    </div>
  );
}
