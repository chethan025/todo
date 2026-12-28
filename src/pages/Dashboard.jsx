import { useState } from "react";
import useLoader from "../hooks/useLoader";
import {
  loadDaily, loadScheduledOn, loadUpcoming, loadOverdue, loadStarredProjects, loadProjects, loadTodos, loadTaskTotals,
} from "../lib/api";
import { addReminder, addTask, pickStatus, tickReminder, tickRoutine, tickTask } from "../lib/changes";
import { addDays, formatTime, localDate, shortDate, taskDateText } from "../lib/date";
import { daySummary } from "../lib/day";
import useLook, { useLookOf } from "../lib/look";
import { themeOf } from "../lib/looks";
import { byStartDate, taskDay } from "../lib/taskDates";
import TaskItem from "../ui/TaskItem";
import TaskRow from "../ui/TaskRow";
import TaskEditor from "../ui/TaskEditor";
import TaskForm from "../ui/TaskForm";
import Modal from "../ui/Modal";
import Panel from "../ui/Panel";
import Progress from "../ui/Progress";
import Empty from "../ui/Empty";
import LoadFailed from "../ui/LoadFailed";
import Skeleton from "../ui/Skeleton";
import Icon from "../ui/Icon";
import QuickAdd, { Fab } from "../ui/QuickAdd";
import Markdown from "../ui/Markdown";
import StatusPicker from "../ui/StatusPicker";
import { DueBadge } from "../ui/TaskBits";
import ProjectIcon from "../ui/ProjectIcon";
import BrimToday from "../ui/brim/Today";
import ClassicToday from "../ui/classic/Today";
import ClayToday from "../ui/clay/Today";
import CozyToday from "../ui/cozy/Today";
import FocusToday from "../ui/focus/Today";
import GlassToday from "../ui/glass/Today";
import PlannerToday from "../ui/planner/Today";
import ReliefToday from "../ui/relief/Today";
import StoneToday from "../ui/stone/Today";

// How each theme arranges the parts made here.
const ARRANGEMENTS = {
  planner: PlannerToday, glass: GlassToday, focus: FocusToday, stone: StoneToday, relief: ReliefToday,
  clay: ClayToday, brim: BrimToday, cozy: CozyToday, classic: ClassicToday,
};

function timeRange(start, end) {
  if (!start && !end) return null;
  return `${formatTime(start) || "…"} – ${formatTime(end) || "…"}`;
}

// The dashboard: Today (overdue tasks, today's tasks and routines) with a
// greeting and totals, the countdowns, starred projects, what's coming up,
// reminders and events. It loads the data and makes the parts; the look puts
// them where it wants them (ui/<theme>/Today.jsx) and can draw the day in its
// own way. Small differences in the parts are in the look's record
// (lib/looks.js).
export default function Dashboard({ user }) {
  const look = useLook();
  const { startTimes, today: { heading: Heading = "h3", routinesApart, plainProjects } } = useLookOf();
  const today = localDate();
  const weekEnd = addDays(today, 7);

  const daily = useLoader(() => loadDaily(today), `daily:${today}`);
  const scheduled = useLoader(() => loadScheduledOn(today), `scheduled:${today}`);
  const overdue = useLoader(() => loadOverdue(today), `overdue:${today}`);
  const upcoming = useLoader(() => loadUpcoming(today), `upcoming:${today}`);
  const todos = useLoader(loadTodos, "todos");
  const starredProjects = useLoader(loadStarredProjects, "starred");
  const projects = useLoader(loadProjects, "projects");
  const totals = useLoader(loadTaskTotals, "totals");
  const [openId, setOpenId] = useState(null);
  const [creating, setCreating] = useState(null);

  const routines = daily.data ?? [];
  const tasks = scheduled.data ?? [];
  const day = daySummary({ routines, tasks, overdue: overdue.data ?? [] });
  const openTodos = (todos.data ?? []).filter((t) => !t.completed);
  const week = (upcoming.data ?? []).filter((t) => taskDay(t, today) <= weekEnd);
  const starred = starredProjects.data ?? [];
  const shownProjects = starred.slice(0, 2);

  const loading = (daily.loading || scheduled.loading) && !daily.data && !scheduled.data;
  // The first of the day's lists that couldn't be loaded.
  const failed = [scheduled, daily, overdue].find((l) => l.failed) ?? null;

  const opened = openId && [...tasks, ...(overdue.data ?? []), ...(upcoming.data ?? [])].find((t) => t.id === openId);
  const onOpen = (t) => setOpenId(t.id);
  const onRoutine = (t, done) => tickRoutine(t, done, today);

  const row = (t) => (
    <TaskRow key={t.id} task={t} today={today}
      onToggle={(d) => tickTask(t, d)} onStatus={(s) => pickStatus(t, s)} onOpen={() => onOpen(t)} />
  );

  const subtitle = loading
    ? "Loading your day…"
    : failed
      ? "Your day didn't load completely."
      : day.left === 0
        ? "You're all done for today."
        : `${day.left} thing${day.left === 1 ? "" : "s"} left to do today${day.lateLeft ? `, ${day.lateLeft} overdue` : ""}.`;

  // Every task and reminder, plus today's routines (not routine history).
  const counted = totals.data && !daily.loading;
  const figures = {
    all: totals.failed ? { value: "–" } : {
      value: counted ? totals.data.done + day.routinesDone : 0,
      max: counted ? totals.data.total + routines.length : 0,
    },
    routines: { value: day.routinesDone, max: routines.length },
    reminders: { value: openTodos.length },
    week: { value: week.length },
  };

  const routineList = daily.loading ? <Skeleton rows={1} /> : daily.failed ? <LoadFailed loader={daily} /> : (
    <ul className="list">
      {routines.map((t) => (
        <TaskItem key={t.id} title={t.title} done={t.completed}
          {...(startTimes
            ? { gutter: formatTime(t["start-time"]) || "–", meta: t["end-time"] ? `until ${formatTime(t["end-time"])}` : null }
            : { meta: timeRange(t["start-time"], t["end-time"]) })}
          onToggle={(d) => onRoutine(t, d)} />
      ))}
    </ul>
  );
  const hasRoutines = daily.loading || daily.failed || routines.length > 0;
  const routinesCount = `${day.routinesDone}/${routines.length}`;
  // Routines as a card of their own. children: another way to show them.
  const routinesPanel = ({ className, rows = 1, children } = {}) => hasRoutines && (
    <Panel title="Routines" href="#/daily" className={className} count={routinesCount}>
      {!children || daily.failed ? routineList : daily.loading ? <Skeleton rows={rows} /> : children}
    </Panel>
  );

  const quickAdd = (
    <QuickAdd placeholder="Add a task for today…" onAdd={(title) => addTask({ title, date: today })}
      onDetails={(title) => setCreating({ title, date: today })} />
  );
  const tasksCount = `${day.tasksDone}/${tasks.length}`;
  const list = (
    <>
      {quickAdd}

      {overdue.failed && <LoadFailed loader={overdue} />}
      {day.late.length > 0 && (
        <div className="group overdue-group">
          <Heading className="group-title"><Icon name="flag" size={13} /> Overdue <span className="count">{day.late.length}</span></Heading>
          <ul className="list">{day.late.map(row)}</ul>
        </div>
      )}

      <div className="group">
        {(day.late.length > 0 || (routines.length > 0 && !routinesApart)) && <Heading className="group-title">Tasks <span className="count">{tasksCount}</span></Heading>}
        {scheduled.loading ? <Skeleton rows={2} /> : scheduled.failed ? <LoadFailed loader={scheduled} /> : tasks.length === 0 ? (
          <p className="muted small today-empty">Nothing scheduled for today. Add one above, or plan ahead in <a className="link" href="#/scheduled">Scheduled</a>.</p>
        ) : (
          <ul className="list">{tasks.map(row)}</ul>
        )}
      </div>

      {hasRoutines && !routinesApart && (
        <div className="group routines-group">
          <Heading className="group-title">
            <a href="#/daily">Routines</a> <span className="count">{routinesCount}</span>
          </Heading>
          {routineList}
        </div>
      )}
    </>
  );

  const starredSection = (
    <section className={plainProjects ? "card panel starred" : "starred"}>
      <div className="panel-head">
        <h2><Icon name="star" size={18} filled className="star-icon" /> Starred projects
          {starred.length > 2 && <span className="count">{starred.length}</span>}</h2>
        <a className="link" href="#/projects">{starred.length > 2 ? `+${starred.length - 2} more` : "All projects"} <Icon name="arrow" size={14} /></a>
      </div>
      {starredProjects.loading ? <Skeleton rows={1} /> : starredProjects.failed ? <LoadFailed loader={starredProjects} /> : (
        <div className="project-cards">
          {shownProjects.map((p) => {
            const done = p.tasks.filter((t) => t.completed).length;
            const open = p.tasks
              .filter((t) => !t.completed)
              .sort(byStartDate);
            return (
              <div key={p.id} className={plainProjects ? "project-card" : "card project-card"}>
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
                        onToggle={(d) => tickTask(t, d)} />
                    ))}
                  </ul>
                )}
                {open.length > 3 && <a className="link more" href={`#/projects/${p.id}`}>+{open.length - 3} more</a>}
              </div>
            );
          })}
          {shownProjects.length < 2 && (
            <a className={`${plainProjects ? "" : "card "}project-card add-starred ${shownProjects.length === 0 ? "wide" : ""}`} href="#/projects">
              <Icon name="star" size={22} />
              <strong>{shownProjects.length ? "Star more projects" : "Add starred projects"}</strong>
              <span className="muted small">Star a project to pin it here.</span>
            </a>
          )}
        </div>
      )}
    </section>
  );

  // What comes after today, or why there's nothing to show.
  const weekList = (children) => (upcoming.loading ? <Skeleton rows={2} /> : upcoming.failed ? <LoadFailed loader={upcoming} /> : children);
  const comingUp = (
    <Panel title="Coming up" href="#/scheduled" count={week.length || null}>
      {weekList(week.length === 0 ? (
        <Empty icon="clock">Nothing in the next 7 days.</Empty>
      ) : (
        <ul className="list">
          {week.map((t) => (
            <TaskItem key={t.id} title={t.title} done={t.completed} onOpen={() => onOpen(t)}
              status={t.status && <StatusPicker value={t.status} />}
              badge={t.date && t.date > today
                ? <span className="due" title={taskDateText(t, today)}>{shortDate(t.date, today)}</span>
                : <DueBadge task={t} today={today} />} />
          ))}
        </ul>
      ))}
    </Panel>
  );

  const reminders = (
    <Panel title="Reminders" href="#/reminders" count={openTodos.length || null}>
      <QuickAdd placeholder="Add a reminder…" label="New reminder" onAdd={(title) => addReminder({ title })} />
      {todos.loading ? <Skeleton rows={2} /> : todos.failed ? <LoadFailed loader={todos} /> : openTodos.length === 0 ? (
        <Empty icon="bell">No open reminders.</Empty>
      ) : (
        <ul className="list">
          {openTodos.slice(0, 5).map((t) => (
            <TaskItem key={t.id} title={t.title} done={false} onToggle={(d) => tickReminder(t, d)} />
          ))}
        </ul>
      )}
      {openTodos.length > 5 && <a className="link more" href="#/reminders">+{openTodos.length - 5} more</a>}
    </Panel>
  );

  const Today = ARRANGEMENTS[themeOf(look)];

  return (
    <div className="page dashboard">
      <Today look={look} userId={user.id} today={today} subtitle={subtitle}
        // the data, and how much of it there is
        day={day} tasks={tasks} routines={routines} week={week} totals={totals.data} figures={figures}
        loading={loading} failed={failed} ready={{ day: Boolean(daily.data && scheduled.data), overdue: Boolean(overdue.data) }}
        // the parts
        addTask={quickAdd} list={list} routinesPanel={routinesPanel} starred={starredSection} comingUp={comingUp} reminders={reminders}
        weekList={weekList} row={row}
        // the count beside "Today" when the list has no heading with it
        tasksCount={day.late.length === 0 && tasks.length > 0 ? tasksCount : null}
        onTick={tickTask} onStatus={pickStatus} onRoutine={onRoutine} onOpen={onOpen} />

      <Fab label="New task for today" onClick={() => setCreating({ date: today })} />

      {creating && (
        <Modal title="New task" onClose={() => setCreating(null)}>
          <TaskForm initial={creating} projects={projects.data ?? []} requireDate submitLabel="Add task"
            onCancel={() => setCreating(null)} onSubmit={addTask} />
        </Modal>
      )}

      {opened && <TaskEditor key={opened.id} task={opened} projects={projects.data ?? []} onClose={() => setOpenId(null)} />}
    </div>
  );
}
