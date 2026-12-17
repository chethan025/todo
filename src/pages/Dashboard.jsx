import { useState } from "react";
import useLoader from "../hooks/useLoader";
import {
  loadDaily, setDailyDone,
  loadScheduledOn, loadUpcoming, setScheduledDone, loadStarredProjects, taskDay,
  loadTodos, addTodo, setTodoDone, withDone, loadTaskTotals, taskChecklist,
} from "../lib/api";
import { addDays, completedText, formatDate, formatTime, localDate, relativeDay } from "../lib/date";
import TaskItem from "../ui/TaskItem";
import StatusPicker from "../ui/StatusPicker";
import Progress from "../ui/Progress";
import Empty from "../ui/Empty";
import Skeleton from "../ui/Skeleton";
import Icon from "../ui/Icon";
import { ProjectTag, DueBadge } from "../ui/TaskBits";
import Markdown from "../ui/Markdown";
import DashboardCountdowns from "../ui/DashboardCountdowns";
import DashboardUpcomingEvents from "../ui/DashboardUpcomingEvents";
import DashboardHello from "../ui/DashboardHello";

function timeRange(start, end) {
  if (!start && !end) return null;
  return `${formatTime(start) || "…"} – ${formatTime(end) || "…"}`;
}

function StatCard({ href, icon, label, value, sub, children, className = "" }) {
  return (
    <a className={`stat ${className}`} href={href}>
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

export default function Dashboard({ user }) {
  const today = localDate();
  const weekEnd = addDays(today, 7);

  const daily = useLoader(() => loadDaily(today), `daily:${today}`);
  const scheduled = useLoader(() => loadScheduledOn(today), `scheduled:${today}`);
  const upcoming = useLoader(() => loadUpcoming(today, 20), `upcoming20:${today}`);
  const todos = useLoader(loadTodos, "todos");
  const starredProjects = useLoader(loadStarredProjects, "starred");
  const totals = useLoader(loadTaskTotals, "totals");

  const [quick, setQuick] = useState("");
  const [saving, setSaving] = useState(false);

  const routines = daily.data ?? [];
  const routinesDone = routines.filter((t) => t.completed).length;
  const todayTasks = scheduled.data ?? [];
  const todayDone = todayTasks.filter((t) => t.completed).length;
  const openTodos = (todos.data ?? []).filter((t) => !t.completed);
  const thisWeek = (upcoming.data ?? []).filter((t) => taskDay(t, today) <= weekEnd);

  const toggle = (loader, save) => async (task, done) => {
    loader.setData((list) => list.map((t) => (t.id === task.id ? withDone(t, done) : t)));
    if (await save(task, done)) totals.reload();
    else loader.reload();
  };
  const toggleRoutine = toggle(daily, (t, d) => setDailyDone(t.id, d, today));
  const toggleTask = toggle(scheduled, (t, d) => setScheduledDone(t.id, d));
  const toggleTodo = toggle(todos, (t, d) => setTodoDone(t.id, d));
  const toggleProjectTask = async (task, done) => {
    starredProjects.setData((list) => list.map((p) => ({
      ...p, tasks: p.tasks.map((t) => (t.id === task.id ? withDone(t, done) : t)),
    })));
    if (await setScheduledDone(task.id, done)) {
      scheduled.reload();
      totals.reload();
    } else starredProjects.reload();
  };

  const addQuick = async (e) => {
    e.preventDefault();
    if (!quick.trim() || saving) return;
    setSaving(true);
    const ok = await addTodo({ title: quick.trim() });
    setSaving(false);
    if (ok) {
      setQuick("");
      todos.reload();
      totals.reload();
    }
  };

  // Every task and reminder, plus today's routines (not routine history).
  const allTotal = totals.data && !daily.loading ? totals.data.total + routines.length : null;
  const allDone = totals.data && !daily.loading ? totals.data.done + routinesDone : null;

  const starred = starredProjects.data ?? [];
  const shownProjects = starred.slice(0, 2);

  const leftToday = routines.length - routinesDone + todayTasks.length - todayDone;

  return (
    <div className="page">
      <DashboardHello userId={user.id} subtitle={daily.loading || scheduled.loading
        ? "Loading your day…"
        : leftToday === 0
          ? "You're all done for today."
          : `${leftToday} thing${leftToday === 1 ? "" : "s"} left to do today.`} />

      <div className="stats">
        <StatCard href="#/scheduled" icon="check" label="All tasks" className="stat-total"
          value={allTotal != null ? <>{allDone}<small>/{allTotal} completed</small></> : "–"}
          sub={allTotal != null && <>{allTotal - allDone} open<span className="stat-extra"> · {totals.data.tasks} tasks · {totals.data.reminders} reminders · {routines.length} routines today</span></>}>
          <Progress value={allDone ?? 0} max={allTotal ?? 0} />
        </StatCard>
        <DashboardCountdowns />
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
          value={thisWeek.length} sub={thisWeek[0] ? `Next: ${relativeDay(taskDay(thisWeek[0], today), today)}` : "Nothing planned"} />
      </div>

      <div className="dash-top">
        <div className="stack">
          <section className="starred">
            <div className="panel-head">
              <h2><Icon name="star" size={18} filled className="star-icon" /> Starred projects
                {starred.length > 2 && <span className="count">{starred.length}</span>}</h2>
              <a className="link" href="#/projects">{starred.length > 2 ? `+${starred.length - 2} more` : "All projects"} <Icon name="arrow" size={14} /></a>
            </div>
            {starredProjects.loading ? <Skeleton rows={1} /> : (
              <div className="project-cards">
                {shownProjects.map((p) => {
                  const done = p.tasks.filter((t) => t.completed).length;
                  const open = p.tasks
                    .filter((t) => !t.completed)
                    .sort((a, b) => (a.due_date ?? "9999").localeCompare(b.due_date ?? "9999") || a.created_at.localeCompare(b.created_at));
                  return (
                    <div key={p.id} className="card project-card">
                      <a className="project-card-head" href={`#/projects/${p.id}`}>
                        <span className="folder-icon"><Icon name="folder" size={18} /></span>
                        <span className="project-name"><Markdown text={p.name} inline noLinks /></span>
                        <span className="muted small">{done}/{p.tasks.length}</span>
                      </a>
                      <Progress value={done} max={p.tasks.length} />
                      {open.length === 0 ? (
                        <p className="muted small">{p.tasks.length ? "All done." : "No todos yet."}</p>
                      ) : (
                        <ul className="list">
                          {open.slice(0, 3).map((t) => (
                            <TaskItem key={t.id} title={t.title} done={false} badge={<DueBadge task={t} />}
                              status={t.status && <StatusPicker value={t.status} />}
                              onToggle={(d) => toggleProjectTask(t, d)} />
                          ))}
                        </ul>
                      )}
                      {open.length > 3 && <a className="link more" href={`#/projects/${p.id}`}>+{open.length - 3} more</a>}
                    </div>
                  );
                })}
                {shownProjects.length < 2 && (
                  <a className={`card project-card add-starred ${shownProjects.length === 0 ? "wide" : ""}`} href="#/projects">
                    <Icon name="star" size={22} />
                    <strong>{shownProjects.length ? "Star more projects" : "Add starred projects"}</strong>
                    <span className="muted small">Star a project to pin it here.</span>
                  </a>
                )}
              </div>
            )}
          </section>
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
        </div>

        <div className="stack">
          <Panel title="Scheduled today" href="#/scheduled" count={todayTasks.length || null}>
            <div className="reserve-4">
              {scheduled.loading ? <Skeleton rows={2} /> : todayTasks.length === 0 ? (
                <Empty icon="calendar">Nothing scheduled for today.</Empty>
              ) : (
                <ul className="list">
                  {todayTasks.map((t) => (
                    <TaskItem key={t.id} title={t.title} done={t.completed}
                      completed={completedText(t.completed_at)}
                      status={t.status && <StatusPicker value={t.status} />}
                      tag={<ProjectTag project={t.project} />}
                      checklist={taskChecklist(t)}
                      meta={t.end_date && t.end_date !== t.date ? `Until ${formatDate(t.end_date)}` : t.note_preview}
                      badge={<DueBadge task={t} />}
                      onToggle={(d) => toggleTask(t, d)} />
                  ))}
                </ul>
              )}
            </div>
          </Panel>
          <Panel title="Coming up" href="#/scheduled">
            {upcoming.loading ? <Skeleton rows={2} /> : thisWeek.length === 0 ? (
              <Empty icon="clock">Nothing in the next 7 days.</Empty>
            ) : (
              <ul className="list">
                {thisWeek.map((t) => (
                  <TaskItem key={t.id} title={t.title}
                    status={t.status && <StatusPicker value={t.status} />}
                    tag={<ProjectTag project={t.project} />}
                    checklist={taskChecklist(t)}
                    meta={t.note_preview}
                    badge={<span className="pill">{t.date && t.date > today ? relativeDay(t.date, today) : `Due ${relativeDay(t.due_date, today).toLowerCase()}`}</span>} />
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>

      <div className="grid-2 dash-bottom">
        <Panel title="Reminders" href="#/reminders" count={openTodos.length || null}>
          <form className="quick-add" onSubmit={addQuick}>
            <input value={quick} onChange={(e) => setQuick(e.target.value)} placeholder="Add a reminder…" aria-label="New reminder" />
            <button className="btn btn-primary btn-icon-only" aria-label="Add reminder" disabled={saving}><Icon name="plus" size={18} /></button>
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
        <DashboardUpcomingEvents />
      </div>
    </div>
  );
}
