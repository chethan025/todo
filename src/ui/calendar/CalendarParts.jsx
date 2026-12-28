import { useState } from "react";
import EventForm from "../EventForm";
import Icon from "../Icon";
import Modal from "../Modal";
import Segmented from "../Segmented";
import TaskForm from "../TaskForm";
import { addEvent } from "../../lib/api";
import { addTask } from "../../lib/changes";
import { dueText, localDate } from "../../lib/date";
import { dueDay } from "../../lib/taskDates";
import { plainText } from "../../lib/text";
import { dayNumber, isOn, longDay, monthDays, monthText, weekdayText } from "../../lib/calendar";
import { Dots } from "./MonthGrid";

const dotsOn = (items, d) => items.filter((i) => i.kind !== "routine" && isOn(i, d));

function MiniDay({ d, items, picked, week, out }) {
  const today = localDate();
  return {
    type: "button",
    className: `cv-mini-day ${d === today ? "is-today" : ""} ${d === picked ? "is-picked" : ""} ${week.includes(d) ? "in-week" : ""} ${out ? "is-out" : ""}`,
    "aria-label": longDay(d),
    "aria-pressed": d === picked,
    "aria-current": d === today ? "date" : undefined,
    children: <><span>{dayNumber(d)}</span><Dots items={dotsOn(items, d)} /></>,
  };
}

// A small month beside the calendar. Dots mark days with something on.
export function MiniMonth({ weeks, picked, week, items, onPick, onMonth }) {
  const month = picked.slice(0, 7);
  return (
    <section className="cv-panel cv-mini" aria-label="Month">
      <div className="cv-mini-head">
        <h2>{monthText(picked)}</h2>
        <button type="button" className="cv-step" aria-label="Previous month" onClick={() => onMonth(-1)}><Icon name="left" size={18} /></button>
        <button type="button" className="cv-step" aria-label="Next month" onClick={() => onMonth(1)}><Icon name="right" size={18} /></button>
      </div>
      <div className="cv-mini-grid">
        {weeks[0].map((d) => <span key={d} className="cv-mini-name" aria-hidden="true">{weekdayText(d)}</span>)}
        {weeks.flat().map((d) => (
          <button key={d} {...MiniDay({ d, items, picked, week, out: d.slice(0, 7) !== month })} onClick={() => onPick(d)} />
        ))}
      </div>
    </section>
  );
}

// Planner: the month as one row of days above the calendar.
export function MonthStrip({ picked, week, items, onPick, onMonth }) {
  return (
    <section className="cv-strip" aria-label="Month">
      <button type="button" className="cv-step" aria-label="Previous month" onClick={() => onMonth(-1)}><Icon name="left" size={18} /></button>
      <div className="cv-strip-days">
        {monthDays(picked).map((d) => (
          <button key={d} {...MiniDay({ d, items, picked, week })} onClick={() => onPick(d)} />
        ))}
      </div>
      <button type="button" className="cv-step" aria-label="Next month" onClick={() => onMonth(1)}><Icon name="right" size={18} /></button>
    </section>
  );
}

// What the calendar shows: a switch per kind, and per project with
// something on it. groups: [{ id, label, kind, color, count }]
export function Filters({ groups, off, onToggle }) {
  return (
    <section className="cv-panel cv-filters" aria-labelledby="cv-show">
      <h2 id="cv-show">Show</h2>
      <ul>
        {groups.map((g) => (
          <li key={g.id}>
            <label className={`cv-filter is-${g.kind}`} style={g.color ? { "--k": g.color } : undefined}>
              <input type="checkbox" className="sr-only" checked={!off.includes(g.id)} onChange={() => onToggle(g.id)} />
              <span className="cv-tick"><Icon name="check" size={13} /></span>
              <span className="cv-filter-name">{g.label}</span>
              <span className="cv-filter-count" aria-label={`${g.count} shown here`}>{g.count}</span>
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Overdue({ tasks, onOpen }) {
  if (!tasks?.length) return null;
  return (
    <section className="cv-panel cv-overdue">
      <h2>Overdue</h2>
      <ul>
        {tasks.slice(0, 4).map((t) => (
          <li key={t.id}>
            <button type="button" aria-haspopup="dialog" onClick={() => onOpen(t)}>
              <span>{plainText(t.title)}</span>
              <small>{dueText(dueDay(t))}</small>
            </button>
          </li>
        ))}
      </ul>
      {tasks.length > 4 && <a href="#/scheduled" className="cv-all">All {tasks.length} overdue</a>}
    </section>
  );
}

// "Create": a task or an event, on the day (and time) it was opened from.
export function CreateDialog({ start, projects, onSaved, onClose }) {
  const [kind, setKind] = useState(start.kind);
  const done = (save) => async (v) => {
    const ok = await save(v);
    if (ok) { onSaved(); onClose(); }
    return ok;
  };
  return (
    <Modal title={kind === "event" ? "New event" : "New task"} onClose={onClose} className="cv-create-dialog">
      <Segmented label="What to add" value={kind} onChange={setKind}
        options={[{ value: "task", label: "Task", icon: "check" }, { value: "event", label: "Event", icon: "hourglass" }]} />
      {kind === "event"
        ? <EventForm defaults={{ event_date: start.day, event_time: start.time }} submitLabel="Add event" onCancel={onClose} onSubmit={done(addEvent)} />
        : <TaskForm initial={{ date: start.day, task_time: start.time ?? "" }} projects={projects} requireDate submitLabel="Add task" onCancel={onClose} onSubmit={done(addTask)} />}
    </Modal>
  );
}
