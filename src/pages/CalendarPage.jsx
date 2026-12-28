import { useEffect, useState, useSyncExternalStore } from "react";
import useLoader from "../hooks/useLoader";
import { loadDaily, loadEvents, loadOverdue, loadProjects, loadTasksBetween } from "../lib/api";
import { addDays, addMonths, localDate } from "../lib/date";
import { eventItems, monthText, monthWeeks, routineItem, taskItem, weekNumber, weekOf, weekText } from "../lib/calendar";
import { useLookOf } from "../lib/look";
import Icon from "../ui/Icon";
import Level from "../ui/brim/Level";
import LoadFailed from "../ui/LoadFailed";
import Segmented from "../ui/Segmented";
import TaskEditor from "../ui/TaskEditor";
import { CreateDialog, Filters, MiniMonth, MonthStrip, Overdue } from "../ui/calendar/CalendarParts";
import MonthGrid from "../ui/calendar/MonthGrid";
import WeekGrid from "../ui/calendar/WeekGrid";
import { plainText } from "../lib/text";
import "../styles/calendar.css";

const phone = typeof window === "undefined" ? null : matchMedia("(max-width: 760px)");
const useNarrow = () => useSyncExternalStore(
  (fn) => { phone.addEventListener("change", fn); return () => phone.removeEventListener("change", fn); },
  () => phone.matches, () => false);

// How a look lays the page out (`calendar` in lib/looks.js; its colours and
// shapes are in its own stylesheet, the grid's geometry in styles/calendar.css):
// - side: a month, the filters and what's overdue beside the calendar
//   (Classic, Glass and Clay on the left, Stone on the right)
// - strip: Planner, the month as a row of days above it, filters below that
// - bare: Focus and Relief, only the filters above it. Focus also gives the
//   picked day the widest column.
const VIEWS = [{ value: "week", label: "Week" }, { value: "month", label: "Month" }];

// What's switched off in the filters, and the view, stay as you left them
// in this browser.
const KEY = "calendar";
function saved() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY)) ?? {};
    return { view: v.view === "month" ? "month" : "week", off: Array.isArray(v.off) ? v.off : [] };
  } catch { return { view: "week", off: [] }; }
}

// Everything with a day on one calendar: at its time, or in the all-day row.
export default function CalendarPage() {
  const today = localDate();
  const narrow = useNarrow();
  const { calendar: layout, spotlight = false } = useLookOf();
  const [picked, setPicked] = useState(today);
  const [{ view, off }, setPrefs] = useState(saved);
  const [creating, setCreating] = useState(null); // { kind, day, time }
  const [openId, setOpenId] = useState(null);

  const weeks = monthWeeks(picked);
  const week = weekOf(picked);
  // The month's weeks, which always include the picked one.
  const from = weeks[0][0];
  const to = weeks.at(-1)[6];
  const tasks = useLoader(() => loadTasksBetween(from, to), `calendar:${from}:${to}`);
  const events = useLoader(loadEvents, "events");
  const routines = useLoader(() => loadDaily(today), `daily:${today}`);
  const overdue = useLoader(() => loadOverdue(today), `overdue:${today}`);
  const projects = useLoader(loadProjects, "projects");

  const change = (next) => setPrefs((p) => {
    const all = { ...p, ...next };
    try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* private mode */ }
    return all;
  });
  const toggle = (id) => change({ off: off.includes(id) ? off.filter((x) => x !== id) : [...off, id] });

  // N adds a task on the picked day.
  useEffect(() => {
    const add = (e) => {
      if (e.defaultPrevented) return;
      e.preventDefault();
      setCreating({ kind: "task", day: picked });
    };
    window.addEventListener("app:new-task", add);
    return () => window.removeEventListener("app:new-task", add);
  }, [picked]);

  const everything = [
    ...(events.data ?? []).flatMap((e) => eventItems(e, from, to)),
    ...week.flatMap((d) => (routines.data ?? []).map((r) => routineItem(r, d, today))).filter(Boolean),
    ...(tasks.data ?? []).map(taskItem),
  ];
  const items = everything.filter((i) => !off.includes(i.group));

  // The filters count what the week or month on screen holds.
  const inView = view === "week" ? week : weeks.flat();
  const seen = everything.filter((i) => i.first <= inView.at(-1) && i.last >= inView[0]);
  const count = (id) => new Set(seen.filter((i) => i.group === id).map((i) => i.id)).size;
  const byProject = new Map(seen.filter((i) => i.project).map((i) => [i.group, i]));
  const groups = [
    { id: "event", kind: "event", label: "Events" },
    ...(view === "week" ? [{ id: "routine", kind: "routine", label: "Routines" }] : []),
    { id: "task", kind: "task", label: "Tasks" },
    ...[...byProject.values()].map((i) => ({ id: i.group, kind: "task", label: plainText(i.project.name), color: i.color })),
  ].map((g) => ({ ...g, count: count(g.id) }));

  const viewTasks = seen.filter((i) => i.kind === "task");
  const viewLeft = viewTasks.filter((i) => !i.done).length;

  const step = (n) => setPicked((d) => (view === "month" ? addMonths(d, n) : addDays(d, n * 7)));
  const stepMonth = (n) => setPicked((d) => addMonths(d, n));
  const showDay = (d) => { setPicked(d); change({ view: "week" }); };

  const opened = openId && [...(tasks.data ?? []), ...(overdue.data ?? [])].find((t) => t.id === openId);
  const open = (t) => setOpenId(t.id);
  const failed = [tasks, events, routines].find((l) => l.failed);
  const filters = <Filters groups={groups} off={off} onToggle={toggle} />;
  const atNow = view === "week" ? week.includes(today) && (!narrow || picked === today) : picked.slice(0, 7) === today.slice(0, 7);

  return (
    <div className={`page cv lay-${layout} view-${view}`}>
      <div className="cv-head">
        <h1><span className="sr-only">Calendar: </span>{view === "week" ? weekText(week[0], narrow ? "short" : "long") : monthText(picked)}</h1>
        {view === "week" && <span className="cv-week-tag">Week {weekNumber(picked)}</span>}
        <div className="cv-steps">
          <button type="button" className="icon-btn" aria-label={`Previous ${view}`} title={`Previous ${view}`} onClick={() => step(-1)}><Icon name="left" size={18} /></button>
          <button type="button" className="btn btn-ghost btn-sm" disabled={atNow} onClick={() => setPicked(today)}>Today</button>
          <button type="button" className="icon-btn" aria-label={`Next ${view}`} title={`Next ${view}`} onClick={() => step(1)}><Icon name="right" size={18} /></button>
        </div>
        <Segmented label="View" options={VIEWS} value={view} onChange={(v) => change({ view: v })} />
        <button type="button" className="btn btn-primary cv-create" onClick={() => setCreating({ kind: "task", day: picked })}>
          <Icon name="plus" size={18} /> <span>Create</span>
        </button>
        {tasks.data && <Level left={viewLeft} total={viewTasks.length} />}
      </div>

      {layout === "strip" && !narrow && <MonthStrip picked={picked} week={week} items={items} onPick={setPicked} onMonth={stepMonth} />}
      {layout !== "side" && !narrow && filters}

      <div className="cv-main">
        {failed && <LoadFailed loader={failed} />}
        {view === "week" ? (
          <WeekGrid strip={week} days={narrow ? [picked] : week} picked={picked} spotlight={spotlight} items={items}
            onPick={setPicked} onOpen={open} onAddAt={(day, time) => setCreating({ kind: "event", day, time })} />
        ) : (
          <MonthGrid weeks={weeks} month={picked.slice(0, 7)} picked={picked} items={items} narrow={narrow}
            onPick={setPicked} onOpen={open} onShowDay={showDay} />
        )}
      </div>

      {layout !== "side" && narrow && filters}
      {layout === "side" && (
        <div className="cv-side">
          {!narrow && <MiniMonth weeks={weeks} picked={picked} week={view === "week" ? week : []} items={items} onPick={setPicked} onMonth={stepMonth} />}
          {filters}
          <Overdue tasks={overdue.data?.filter((t) => !t.completed && !off.includes(taskItem(t).group))} onOpen={open} />
        </div>
      )}

      {creating && (
        <CreateDialog start={creating} projects={projects.data ?? []} onClose={() => setCreating(null)}
          onSaved={events.reload} />
      )}
      {opened && (
        <TaskEditor key={opened.id} task={opened} projects={projects.data ?? []} onClose={() => setOpenId(null)} />
      )}
    </div>
  );
}
