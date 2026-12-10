import { useState } from "react";
import useLoader from "../hooks/useLoader";
import {
  loadDaily, setDailyDone,
  loadScheduledOn, loadUpcoming, setScheduledDone,
  loadTodos, addTodo, setTodoDone,
} from "../lib/api";
import { addDays, formatDate, formatTime, greeting, localDate, relativeDay } from "../lib/date";
import TaskItem from "../ui/TaskItem";
import Progress from "../ui/Progress";
import Empty from "../ui/Empty";
import Skeleton from "../ui/Skeleton";
import Icon from "../ui/Icon";

function timeRange(start, end) {
  if (!start && !end) return null;
  return `${formatTime(start) || "…"} – ${formatTime(end) || "…"}`;
}

function StatCard({ href, icon, label, value, sub, children }) {
  return (
    <a className="stat" href={href}>
      <span className="stat-label"><Icon name={icon} size={16} />{label}</span>
      <span className="stat-value">{value}</span>
      {sub && <span className="stat-sub">{sub}</span>}
      {children}
    </a>
  );
}

function Panel({ title, href, count, children }) {
  return (
    <section className="card panel">
      <div className="panel-head">
        <h2>{title}{count != null && <span className="count">{count}</span>}</h2>
        {href && <a className="link" href={href}>View all <Icon name="arrow" size={14} /></a>}
      </div>
      {children}
    </section>
  );
}

export default function Dashboard() {
  const today = localDate();
  const weekEnd = addDays(today, 7);

  const daily = useLoader(() => loadDaily(today), today);
  const scheduled = useLoader(() => loadScheduledOn(today), today);
  const upcoming = useLoader(() => loadUpcoming(today, 20), today);
  const todos = useLoader(loadTodos, "todos");

  const [quick, setQuick] = useState("");

  const routines = daily.data ?? [];
  const routinesDone = routines.filter((t) => t.completed).length;
  const todayTasks = scheduled.data ?? [];
  const todayDone = todayTasks.filter((t) => t.completed).length;
  const openTodos = (todos.data ?? []).filter((t) => !t.completed);
  const thisWeek = (upcoming.data ?? []).filter((t) => t.date <= weekEnd);

  const toggle = (loader, save) => async (task, done) => {
    loader.setData((list) => list.map((t) => (t.id === task.id ? { ...t, completed: done } : t)));
    if (!(await save(task, done))) loader.reload();
  };
  const toggleRoutine = toggle(daily, (t, d) => setDailyDone(t.id, d, today));
  const toggleTask = toggle(scheduled, (t, d) => setScheduledDone(t.id, d));
  const toggleTodo = toggle(todos, (t, d) => setTodoDone(t.id, d));

  const addQuick = async (e) => {
    e.preventDefault();
    if (!quick.trim()) return;
    if (await addTodo({ title: quick.trim() })) {
      setQuick("");
      todos.reload();
    }
  };

  const leftToday = routines.length - routinesDone + todayTasks.length - todayDone;

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <p className="eyebrow">{formatDate(today)}</p>
          <h1>{greeting()}</h1>
          <p className="muted">
            {daily.loading || scheduled.loading
              ? "Loading your day…"
              : leftToday === 0
                ? "You're all done for today."
                : `${leftToday} thing${leftToday === 1 ? "" : "s"} left to do today.`}
          </p>
        </div>
      </div>

      <div className="stats">
        <StatCard href="#/daily" icon="daily" label="Routines"
          value={<>{routinesDone}<small>/{routines.length}</small></>} >
          <Progress value={routinesDone} max={routines.length} />
        </StatCard>
        <StatCard href="#/scheduled" icon="calendar" label="Scheduled today"
          value={<>{todayDone}<small>/{todayTasks.length}</small></>} >
          <Progress value={todayDone} max={todayTasks.length} />
        </StatCard>
        <StatCard href="#/reminders" icon="bell" label="Open reminders"
          value={openTodos.length} sub={`${(todos.data ?? []).length - openTodos.length} done`} />
        <StatCard href="#/scheduled" icon="clock" label="Next 7 days"
          value={thisWeek.length} sub={thisWeek[0] ? `Next: ${relativeDay(thisWeek[0].date, today)}` : "Nothing planned"} />
      </div>

      <div className="grid-2">
        <Panel title="Today's routines" href="#/daily" count={routines.length || null}>
          {daily.loading ? <Skeleton /> : routines.length === 0 ? (
            <Empty icon="daily">No routines yet. <a className="link" href="#/daily">Add one</a></Empty>
          ) : (
            <ul className="list">
              {routines.map((t) => (
                <TaskItem key={t.id} title={t.title} done={t.completed}
                  meta={timeRange(t["start-time"], t["end-time"])}
                  onToggle={(d) => toggleRoutine(t, d)} />
              ))}
            </ul>
          )}
        </Panel>

        <div className="stack">
          <Panel title="Scheduled today" href="#/scheduled" count={todayTasks.length || null}>
            {scheduled.loading ? <Skeleton rows={2} /> : todayTasks.length === 0 ? (
              <Empty icon="calendar">Nothing scheduled for today.</Empty>
            ) : (
              <ul className="list">
                {todayTasks.map((t) => (
                  <TaskItem key={t.id} title={t.title} done={t.completed}
                    meta={t.end_date && t.end_date !== t.date ? `Until ${formatDate(t.end_date)}` : t.note}
                    onToggle={(d) => toggleTask(t, d)} />
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Reminders" href="#/reminders" count={openTodos.length || null}>
            <form className="quick-add" onSubmit={addQuick}>
              <input value={quick} onChange={(e) => setQuick(e.target.value)} placeholder="Add a reminder…" aria-label="New reminder" />
              <button className="btn btn-primary btn-icon-only" aria-label="Add reminder"><Icon name="plus" size={18} /></button>
            </form>
            {todos.loading ? <Skeleton rows={2} /> : openTodos.length === 0 ? (
              <Empty icon="bell">No open reminders.</Empty>
            ) : (
              <ul className="list">
                {openTodos.slice(0, 5).map((t) => (
                  <TaskItem key={t.id} title={t.title} done={false} meta={t.note}
                    onToggle={(d) => toggleTodo(t, d)} />
                ))}
              </ul>
            )}
            {openTodos.length > 5 && <a className="link more" href="#/reminders">+{openTodos.length - 5} more</a>}
          </Panel>

          <Panel title="Coming up" href="#/scheduled">
            {upcoming.loading ? <Skeleton rows={2} /> : thisWeek.length === 0 ? (
              <Empty icon="clock">Nothing in the next 7 days.</Empty>
            ) : (
              <ul className="list">
                {thisWeek.map((t) => (
                  <TaskItem key={t.id} title={t.title}
                    meta={t.note}
                    badge={<span className="pill">{relativeDay(t.date, today)}</span>} />
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
