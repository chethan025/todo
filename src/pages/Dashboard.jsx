import { useState } from "react";
import useLoader from "../hooks/useLoader";
import {
  loadDaily, setDailyDone,
  loadScheduledOn, loadUpcoming, loadOverdue, setScheduledDone, loadStarredProjects, loadProjects, taskDay, byStartDate,
  loadTodos, addTodo, setTodoDone, withDone, withStatus, loadTaskTotals, addScheduled, setTaskStatus, deleteScheduled,
} from "../lib/api";
import { addDays, formatTime, localDate, shortDate, taskDateText } from "../lib/date";
import TaskItem from "../ui/TaskItem";
import TaskRow from "../ui/TaskRow";
import TaskEditor from "../ui/TaskEditor";
import TaskForm from "../ui/TaskForm";
import Modal from "../ui/Modal";
import Progress from "../ui/Progress";
import Empty from "../ui/Empty";
import Skeleton from "../ui/Skeleton";
import Icon from "../ui/Icon";
import QuickAdd, { Fab } from "../ui/QuickAdd";
import Markdown from "../ui/Markdown";
import StatusPicker from "../ui/StatusPicker";
import { DueBadge } from "../ui/TaskBits";
import ProjectIcon from "../ui/ProjectIcon";
import DashboardCountdowns from "../ui/DashboardCountdowns";
import DashboardUpcomingEvents from "../ui/DashboardUpcomingEvents";
import { DayPage, ClassicHello, CalmHello, FocusHead } from "../ui/DashboardHello";
import { NextUp, DayLine } from "../ui/FocusToday";
import { hasDayLine } from "../lib/dayLine";
import { DayDial, RoutinePads, WeekAhead } from "../ui/relief/TodayParts";
import DayBalls from "../ui/clay/DayBalls";
import BrimGrid from "../ui/brim/BrimGrid";
import BrimDay from "../ui/brim/BrimDay";
import Level from "../ui/brim/Level";
import useLook, { themeOf } from "../lib/look";
import CozyWindow from "../ui/CozyWindow";
import Widget from "../ui/Widget";
import TaskStats from "../ui/TaskStats";

// Classic look: a small totals card.
function MiniStat({ href, icon, label, value, max }) {
  return (
    <a className="mini-stat" href={href}>
      <span className="mini-stat-label"><Icon name={icon} size={14} />{label}</span>
      <span className="mini-stat-value">{value}{max != null && <small>/{max}</small>}</span>
      {max != null && <Progress value={value} max={max} />}
    </a>
  );
}

// Planner and Stone: one figure in the day's tally ("2/4 routines"), linking to its page.
function Tally({ href, value, max, label }) {
  return (
    <a className="tally-item" href={href}>
      <strong>{value}{max != null && <small>/{max}</small>}</strong> {label}
    </a>
  );
}

function timeRange(start, end) {
  if (!start && !end) return null;
  return `${formatTime(start) || "…"} – ${formatTime(end) || "…"}`;
}

function Panel({ title, href, count, children, className = "" }) {
  return (
    <section className={`card panel ${className}`}>
      <div className="panel-head">
        <h2>{title}{count != null && <span className="count">{count}</span>}</h2>
        {href && <a className="link" href={href}>View all <Icon name="arrow" size={14} /></a>}
      </div>
      {children}
    </section>
  );
}

// The dashboard: Today (overdue tasks, today's tasks and routines) with a
// greeting and totals, the countdowns, starred projects, what's coming up,
// reminders and events. The same parts, laid out per look:
// - Planner: two columns. Today as a planner day page with starred projects
//   below it; countdowns, coming up, reminders and events in a rail beside.
// - Classic: greeting, totals cards, countdown strip, Today, then the rest
//   in pairs.
// - Stone: one calm column. The greeting with the day's progress, the
//   countdowns, Today on one sheet, then "Later": coming up and reminders
//   side by side, starred projects and events below.
// - Focus: the day's work on the left (the date, the next task in the
//   spotlight, the day line of what has a time, then the lists); countdowns, coming
//   up, reminders, starred projects and events in a quiet column beside it.
// - Glass: the date, then a row of glass cards (task figures, the day line of
//   what has a time, countdowns), then a board of cards: today's tasks with routines
//   beside them; coming up, reminders and events in a row; starred projects.
// - Relief: the day's dial beside the date and countdowns, today's tasks
//   and events beside push-pads for routines and reminders, a key per day
//   for the week ahead, then starred projects.
// - Clay: the date over a tray with a ball per thing to do, then a block of
//   clay per part of the day in its page's colour: today's tasks and what's
//   coming up beside routines, reminders and events, then starred projects.
// - Brim: a flat level behind the page stands as high as what's left of
//   today and drains as things get done; the day is lines of type (bigger
//   for more time planned), and the rest is plain columns under it. Its
//   grids (ui/brim/BrimGrid) put the same parts in tiles, the level in one.
export default function Dashboard({ user }) {
  const look = useLook();
  const planner = look === "planner";
  const stone = look === "stone";
  const focus = look === "focus";
  const glass = look === "glass";
  const relief = look === "relief";
  const clay = look === "clay";
  const brim = themeOf(look) === "brim";
  const cozy = themeOf(look) === "cozy";
  const today = localDate();
  const weekEnd = addDays(today, 7);

  const daily = useLoader(() => loadDaily(today), `daily:${today}`);
  const scheduled = useLoader(() => loadScheduledOn(today), `scheduled:${today}`);
  const overdue = useLoader(() => loadOverdue(today), `overdue:${today}`);
  const upcoming = useLoader(() => loadUpcoming(today, 20), `upcoming20:${today}`);
  const todos = useLoader(loadTodos, "todos");
  const starredProjects = useLoader(loadStarredProjects, "starred");
  const projects = useLoader(loadProjects, "projects");
  const totals = useLoader(loadTaskTotals, "totals");
  const [openId, setOpenId] = useState(null);
  const [creating, setCreating] = useState(null);

  const routines = daily.data ?? [];
  const routinesDone = routines.filter((t) => t.completed).length;
  const todayTasks = scheduled.data ?? [];
  const todayDone = todayTasks.filter((t) => t.completed).length;
  const late = (overdue.data ?? []).filter((t) => !todayTasks.some((x) => x.id === t.id));
  const lateLeft = late.filter((t) => !t.completed).length;
  const openTodos = (todos.data ?? []).filter((t) => !t.completed);
  const thisWeek = (upcoming.data ?? []).filter((t) => taskDay(t, today) <= weekEnd);

  const taskLoaders = [scheduled, overdue, upcoming];
  const reloadTasks = () => { taskLoaders.forEach((l) => l.reload()); starredProjects.reload(); totals.reload(); };
  const patchTasks = (id, update) => taskLoaders.forEach((l) => l.setData((list) => list?.map((t) => (t.id === id ? update(t) : t))));

  const toggleTask = async (task, done) => {
    patchTasks(task.id, (t) => withDone(t, done));
    if (await setScheduledDone(task, done)) { totals.reload(); starredProjects.reload(); }
    else reloadTasks();
  };
  const changeStatus = async (task, status) => {
    patchTasks(task.id, (t) => withStatus(t, status));
    if (!(await setTaskStatus(task, status))) reloadTasks();
  };
  const toggleRoutine = async (task, done) => {
    daily.setData((list) => list.map((t) => (t.id === task.id ? { ...t, completed: done } : t)));
    if (await setDailyDone(task.id, done, today)) totals.reload();
    else daily.reload();
  };
  const toggleTodo = async (task, done) => {
    todos.setData((list) => list.map((t) => (t.id === task.id ? withDone(t, done) : t)));
    if (await setTodoDone(task, done)) totals.reload();
    else todos.reload();
  };
  const toggleProjectTask = async (task, done) => {
    starredProjects.setData((list) => list.map((p) => ({
      ...p, tasks: p.tasks.map((t) => (t.id === task.id ? withDone(t, done) : t)),
    })));
    if (await setScheduledDone(task, done)) {
      scheduled.reload();
      overdue.reload();
      totals.reload();
    } else starredProjects.reload();
  };

  const addToday = async (title) => {
    const ok = await addScheduled({ title, date: today });
    if (ok) reloadTasks();
    return ok;
  };
  const addReminder = async (title) => {
    const ok = await addTodo({ title });
    if (ok) { todos.reload(); totals.reload(); }
    return ok;
  };

  // Every task and reminder, plus today's routines (not routine history).
  const allTotal = totals.data && !daily.loading ? totals.data.total + routines.length : null;
  const allDone = totals.data && !daily.loading ? totals.data.done + routinesDone : null;

  const starred = starredProjects.data ?? [];
  const shownProjects = starred.slice(0, 2);

  const leftToday = routines.length - routinesDone + todayTasks.length - todayDone + lateLeft;
  const loadingDay = (daily.loading || scheduled.loading) && !daily.data && !scheduled.data;

  const allTasks = [...todayTasks, ...(overdue.data ?? []), ...(upcoming.data ?? [])];
  const opened = openId && allTasks.find((t) => t.id === openId);

  const row = (t) => (
    <TaskRow key={t.id} task={t} today={today}
      onToggle={(d) => toggleTask(t, d)} onStatus={(s) => changeStatus(t, s)} onOpen={() => setOpenId(t.id)} />
  );

  const subtitle = loadingDay
    ? "Loading your day…"
    : leftToday === 0
      ? "You're all done for today."
      : `${leftToday} thing${leftToday === 1 ? "" : "s"} left to do today${lateLeft ? `, ${lateLeft} overdue` : ""}.`;

  // Group headings sit under the page's h1 (Planner, Stone, Cozy) or the "Today" h2.
  const G = planner || stone || focus || cozy || brim ? "h2" : "h3";
  const routineList = daily.loading ? <Skeleton rows={1} /> : (
    <ul className="list">
      {routines.map((t) => (
        <TaskItem key={t.id} title={t.title} done={t.completed}
          {...(planner
            ? { gutter: formatTime(t["start-time"]) || "–", meta: t["end-time"] ? `until ${formatTime(t["end-time"])}` : null }
            : { meta: timeRange(t["start-time"], t["end-time"]) })}
          onToggle={(d) => toggleRoutine(t, d)} />
      ))}
    </ul>
  );
  // These looks give routines a card of their own.
  const routinesApart = glass || relief || clay;
  const hasRoutines = daily.loading || routines.length > 0;
  const addTask = (
    <QuickAdd placeholder="Add a task for today…" onAdd={addToday} onDetails={(title) => setCreating({ title, date: today })} />
  );
  // Brim: finished things leave the day for a small list below it.
  const finished = brim && [
    ...[...late, ...todayTasks].filter((t) => t.completed).map(row),
    ...routines.filter((t) => t.completed).map((t) => (
      <TaskItem key={`routine-${t.id}`} title={t.title} done onToggle={(d) => toggleRoutine(t, d)} />
    )),
  ];
  const todayParts = (
    <>
      {addTask}

      {late.length > 0 && (
        <div className="group overdue-group">
          <G className="group-title"><Icon name="flag" size={13} /> Overdue <span className="count">{late.length}</span></G>
          <ul className="list">{late.map(row)}</ul>
        </div>
      )}

      <div className="group">
        {(late.length > 0 || (routines.length > 0 && !routinesApart)) && <G className="group-title">Tasks <span className="count">{todayDone}/{todayTasks.length}</span></G>}
        {scheduled.loading ? <Skeleton rows={2} /> : todayTasks.length === 0 ? (
          <p className="muted small today-empty">Nothing scheduled for today. Add one above, or plan ahead in <a className="link" href="#/scheduled">Scheduled</a>.</p>
        ) : (
          <ul className="list">{todayTasks.map(row)}</ul>
        )}
      </div>

      {hasRoutines && !routinesApart && (
        <div className="group routines-group">
          <G className="group-title">
            <a href="#/daily">Routines</a> <span className="count">{routinesDone}/{routines.length}</span>
          </G>
          {routineList}
        </div>
      )}
    </>
  );

  const brimLevel = brim && !loadingDay && (
    <Level left={leftToday} total={todayTasks.length + routines.length + late.length} />
  );
  const brimToday = brim && (
    <section className="brim-today" aria-label="Today">
      {loadingDay ? <Skeleton rows={3} /> : leftToday > 0 ? (
        <BrimDay late={late} tasks={todayTasks} routines={routines} today={today} onToggleTask={toggleTask}
          onToggleRoutine={toggleRoutine} onStatus={changeStatus} onOpen={(t) => setOpenId(t.id)} />
      ) : (
        <p className="brim-clear">{finished.length > 0 ? "All clear. The rest of today is yours." : "Nothing planned for today."}</p>
      )}
      {addTask}
      {finished.length > 0 && (
        <div className="group">
          <G className="group-title">Done today <span className="count">{finished.length}</span></G>
          <ul className="list brim-done">{finished}</ul>
        </div>
      )}
    </section>
  );

  const starredSection = (
    <section className={planner ? "card panel starred" : "starred"}>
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
              .sort(byStartDate);
            return (
              <div key={p.id} className={planner ? "project-card" : "card project-card"}>
                <a className="project-card-head" href={`#/projects/${p.id}`}>
                  <ProjectIcon project={p} />
                  <span className="project-name"><Markdown text={p.name} inline noLinks /></span>
                  <span className="muted small">{done}/{p.tasks.length}</span>
                </a>
                <Progress value={done} max={p.tasks.length} />
                {open.length === 0 ? (
                  <p className="muted small">{p.tasks.length ? "All done." : "No todos yet."}</p>
                ) : (
                  <ul className="list">
                    {open.slice(0, 3).map((t) => (
                      <TaskItem key={t.id} title={t.title} done={false} badge={<DueBadge task={t} today={today} />}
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
            <a className={`${planner ? "" : "card "}project-card add-starred ${shownProjects.length === 0 ? "wide" : ""}`} href="#/projects">
              <Icon name="star" size={22} />
              <strong>{shownProjects.length ? "Star more projects" : "Add starred projects"}</strong>
              <span className="muted small">Star a project to pin it here.</span>
            </a>
          )}
        </div>
      )}
    </section>
  );

  const comingUp = (
    <Panel title="Coming up" href="#/scheduled" count={thisWeek.length || null}>
      {upcoming.loading ? <Skeleton rows={2} /> : thisWeek.length === 0 ? (
        <Empty icon="clock">Nothing in the next 7 days.</Empty>
      ) : (
        <ul className="list">
          {thisWeek.map((t) => (
            <TaskItem key={t.id} title={t.title} onOpen={() => setOpenId(t.id)}
              status={t.status && <StatusPicker value={t.status} />}
              badge={t.date && t.date > today
                ? <span className="due" title={taskDateText(t, today)}>{shortDate(t.date, today)}</span>
                : <DueBadge task={t} today={today} />} />
          ))}
        </ul>
      )}
    </Panel>
  );

  const reminders = (
    <Panel title="Reminders" href="#/reminders" count={openTodos.length || null}>
      <QuickAdd placeholder="Add a reminder…" label="New reminder" onAdd={addReminder} />
      {todos.loading ? <Skeleton rows={2} /> : openTodos.length === 0 ? (
        <Empty icon="bell">No open reminders.</Empty>
      ) : (
        <ul className="list">
          {openTodos.slice(0, 5).map((t) => (
            <TaskItem key={t.id} title={t.title} done={false} onToggle={(d) => toggleTodo(t, d)} />
          ))}
        </ul>
      )}
      {openTodos.length > 5 && <a className="link more" href="#/reminders">+{openTodos.length - 5} more</a>}
    </Panel>
  );

  const tally = (
    <nav className="tally" aria-label="Totals">
      <Tally href="#/scheduled" value={allDone ?? 0} max={allTotal ?? 0} label="done in all" />
      <Tally href="#/daily" value={routinesDone} max={routines.length} label="routines" />
      <Tally href="#/reminders" value={openTodos.length} label={openTodos.length === 1 ? "reminder" : "reminders"} />
      <Tally href="#/scheduled" value={thisWeek.length} label="in the next 7 days" />
    </nav>
  );

  const nextTask = late[0] ?? todayTasks.find((t) => !t.completed) ?? null;

  const layout = focus ? (
    <div className="focus-today">
      <div className="focus-work">
        <FocusHead userId={user.id} subtitle={subtitle} />
        {!loadingDay && (
          <NextUp task={nextTask} today={today} onToggle={toggleTask} onStatus={changeStatus}
            onOpen={(t) => setOpenId(t.id)} />
        )}
        {hasDayLine(routines, todayTasks) && <DayLine routines={routines} tasks={todayTasks} />}
        <section className="focus-lists" aria-label="Today">{todayParts}</section>
      </div>
      <aside className="focus-side" aria-label="Ahead">
        <DashboardCountdowns />
        {comingUp}
        {starredSection}
        {reminders}
        <DashboardUpcomingEvents />
      </aside>
    </div>
  ) : glass ? (
    <div className="glass-today">
      <FocusHead userId={user.id} subtitle={subtitle} />
      <div className="glass-widgets">
        <Widget className="stats-widget">
          <TaskStats totals={totals.data} overdue={overdue.data && late.filter((t) => !t.completed).length} />
        </Widget>
        <Widget className="day-widget" role="region" aria-labelledby="day-widget-title">
          <h2 className="widget-title" id="day-widget-title">Your day</h2>
          <DayLine routines={routines} tasks={todayTasks} />
          {daily.data && scheduled.data && !hasDayLine(routines, todayTasks) && (
            <p className="day-empty">
              Tasks and routines with a time show up here.{" "}
              <a className="link" href="#/scheduled">Add one</a>
            </p>
          )}
        </Widget>
        <Widget className="countdown-widget"><DashboardCountdowns /></Widget>
      </div>
      <div className="glass-board">
        <Panel title="Today" href="#/scheduled" className="board-today"
          count={late.length === 0 && todayTasks.length > 0 ? `${todayDone}/${todayTasks.length}` : null}>
          {todayParts}
        </Panel>
        {hasRoutines && (
          <Panel title="Routines" href="#/daily" count={`${routinesDone}/${routines.length}`}>{routineList}</Panel>
        )}
        {comingUp}
        {reminders}
        <DashboardUpcomingEvents />
        {starredSection}
      </div>
    </div>
  ) : clay ? (
    <div className="table-top">
      <div className="table-head">
        <FocusHead userId={user.id} subtitle={subtitle} />
        <DashboardCountdowns />
      </div>
      <DayBalls late={late} tasks={todayTasks} routines={routines} loading={loadingDay} />
      <div className="table-columns">
        <div className="table-column">
          <Panel title="Today" href="#/scheduled" className="clay-dashboard"
            count={late.length === 0 && todayTasks.length > 0 ? `${todayDone}/${todayTasks.length}` : null}>
            {todayParts}
          </Panel>
          <div className="clay-scheduled">{comingUp}</div>
        </div>
        <div className="table-column">
          {hasRoutines && (
            <Panel title="Routines" href="#/daily" className="clay-daily" count={`${routinesDone}/${routines.length}`}>{routineList}</Panel>
          )}
          <div className="clay-reminders">{reminders}</div>
          <div className="clay-events"><DashboardUpcomingEvents /></div>
        </div>
      </div>
      <div className="clay-projects">{starredSection}</div>
    </div>
  ) : brim ? (look === "brim" ? (
    <div className="brim">
      {brimLevel}
      <FocusHead userId={user.id} subtitle={subtitle} />
      {brimToday}
      <DashboardCountdowns />
      <div className="brim-rest">
        {comingUp}
        {reminders}
        <DashboardUpcomingEvents />
      </div>
      {starredSection}
    </div>
  ) : (
    <BrimGrid layout={look.slice(5)} starred={starredSection} parts={{
      glass: <>{brimLevel}<FocusHead userId={user.id} subtitle={subtitle} /></>,
      today: brimToday, soon: comingUp, reminders,
      countdowns: <DashboardCountdowns />, events: <DashboardUpcomingEvents />,
    }} />
  )
  ) : relief ? (
    <div className="desk">
      <div className="desk-top">
        <DayDial done={todayDone + routinesDone} total={todayTasks.length + routines.length + late.length} loading={loadingDay} />
        <FocusHead userId={user.id} subtitle={subtitle} />
        <DashboardCountdowns />
      </div>
      <div className="desk-column">
        <Panel title="Today" href="#/scheduled"
          count={late.length === 0 && todayTasks.length > 0 ? `${todayDone}/${todayTasks.length}` : null}>
          {todayParts}
        </Panel>
        <DashboardUpcomingEvents />
      </div>
      <div className="desk-column">
        {hasRoutines && (
          <Panel title="Routines" href="#/daily" count={`${routinesDone}/${routines.length}`}>
            {daily.loading ? <Skeleton rows={2} /> : <RoutinePads routines={routines} onToggle={toggleRoutine} />}
          </Panel>
        )}
        {reminders}
      </div>
      <Panel title="Next 7 days" href="#/scheduled" className="desk-week">
        {upcoming.loading ? <Skeleton rows={2} /> : <WeekAhead tasks={thisWeek} today={today} row={row} />}
      </Panel>
      {starredSection}
    </div>
  ) : stone ? (
    <div className="calm">
      <CalmHello userId={user.id} subtitle={subtitle}
        done={todayDone + routinesDone} total={todayTasks.length + routines.length + late.length} tally={tally} />
      <DashboardCountdowns />
      <section className="card calm-today" aria-label="Today">{todayParts}</section>
      <div className="calm-later">
        {comingUp}
        {reminders}
        {starredSection}
        <DashboardUpcomingEvents />
      </div>
    </div>
  ) : cozy ? (
    <div className="cozy-today">
      <div className="cozy-hearth">
        <CalmHello userId={user.id} subtitle={subtitle}
          done={todayDone + routinesDone} total={todayTasks.length + routines.length + late.length} />
        <CozyWindow look={look} />
      </div>
      <DashboardCountdowns />
      <div className="cozy-room">
        <div className="cozy-work">
          <section className="card cozy-main" aria-label="Today">{todayParts}</section>
          {starredSection}
        </div>
        <aside className="cozy-side" aria-label="Ahead">
          {comingUp}
          {reminders}
          <DashboardUpcomingEvents />
        </aside>
      </div>
    </div>
  ) : planner ? (
    <div className="today-layout">
      <div className="today-main">
        <DayPage userId={user.id} subtitle={subtitle}
          tally={tally}
          aside={<a className="link day-link" href="#/scheduled">Scheduled <Icon name="arrow" size={14} /></a>}>
          {todayParts}
        </DayPage>
        {starredSection}
      </div>
      <aside className="today-rail" aria-label="Ahead">
        <DashboardCountdowns />
        {comingUp}
        {reminders}
        <DashboardUpcomingEvents />
      </aside>
    </div>
  ) : (
    <>
      <ClassicHello userId={user.id} subtitle={subtitle} />

      <section className="mini-stats" aria-label="Totals">
        <MiniStat href="#/scheduled" icon="check" label="All tasks done" value={allDone ?? 0} max={allTotal ?? 0} />
        <MiniStat href="#/daily" icon="daily" label="Routines today" value={routinesDone} max={routines.length} />
        <MiniStat href="#/reminders" icon="bell" label="Open reminders" value={openTodos.length} />
        <MiniStat href="#/scheduled" icon="clock" label="Next 7 days" value={thisWeek.length} />
      </section>

      <DashboardCountdowns />

      <section className="card today-hero" aria-labelledby="today-title">
        <div className="panel-head">
          <h2 id="today-title">Today</h2>
          <a className="link" href="#/scheduled">Scheduled <Icon name="arrow" size={14} /></a>
        </div>
        {todayParts}
      </section>

      <div className="grid-2 dash-row">
        {starredSection}
        {comingUp}
      </div>

      <div className="grid-2 dash-row">
        {reminders}
        <DashboardUpcomingEvents />
      </div>
    </>
  );

  return (
    <div className="page dashboard">
      {layout}

      <Fab label="New task for today" onClick={() => setCreating({ date: today })} />

      {creating && (
        <Modal title="New task" onClose={() => setCreating(null)}>
          <TaskForm initial={creating} projects={projects.data ?? []} requireDate submitLabel="Add task"
            onCancel={() => setCreating(null)}
            onSubmit={async (v) => {
              const ok = await addScheduled(v);
              if (ok) reloadTasks();
              return ok;
            }} />
        </Modal>
      )}

      {opened && (
        <TaskEditor key={opened.id} task={opened} projects={projects.data ?? []}
          onClose={() => setOpenId(null)} onChanged={reloadTasks} onToggle={toggleTask}
          onDelete={async () => { if (await deleteScheduled(opened.id)) reloadTasks(); }} />
      )}
    </div>
  );
}
