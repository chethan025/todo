import { useState } from "react";
import Icon from "./Icon";
import DateRangePicker from "./DateRangePicker";
import useLoader from "../hooks/useLoader";
import { loadEventTypes } from "../lib/api";
import { typeColor, typeIcon } from "../lib/eventTypes";
import "../styles/event-types.css";
import TimeRange from "./TimeRange";
import MarkdownField from "./MarkdownField";
import { REPEATS, countdownFromChoice, eventLength, nextStart, repeatOf, repeatText } from "../lib/events";
import { addDays, daysBetween, formatDate, formatTime, localDate, minutes, timeOf } from "../lib/date";

const CHOICES = [
  { value: "now", label: "Now" },
  { value: "tomorrow", label: "Tomorrow" },
  { value: "week", label: "Week before" },
  { value: "custom", label: "Custom date" },
];

// An hour after a time, if that's still the same day.
const hourLater = (time) => (time && minutes(time) + 60 < 1440 ? timeOf(minutes(time) + 60) : "");

const toast = (text) => window.dispatchEvent(new CustomEvent("app:toast", { detail: text }));

// Form for a new or existing event.
// "Countdown starts" decides when the event moves from Upcoming to Ongoing:
// now, tomorrow, a week before it, or on a chosen date. The last two are kept
// as days before the event, for each time it repeats. Editing keeps the
// current start unless another choice is picked.
// onSubmit(values) returns true on success; a new-event form then clears.
// A repeating event is edited by the dates of its first time; set to repeat
// no more, it stays on the date it had come to.
// defaults: a new event's date and start time (e.g. from the calendar); it
// then lasts an hour until changed.
export default function EventForm({ initial: shown, defaults, defaultName = "", submitLabel, onSubmit, onCancel }) {
  const initial = shown?.first ?? shown;
  const editing = Boolean(initial);
  const [f, setF] = useState(() => ({
    name: initial?.name ?? defaultName,
    description: initial?.description ?? "",
    event_date: initial?.event_date ?? defaults?.event_date ?? "",
    end_date: initial?.end_date ?? "",
    event_time: formatTime(initial?.event_time ?? defaults?.event_time),
    event_end_time: initial ? formatTime(initial.event_end_time) : hourLater(defaults?.event_time),
    type_id: initial?.type_id ?? null,
    repeats: initial?.repeats ?? null,
    from: !editing ? "now" : initial.countdown_days == null ? "keep" : initial.countdown_days === 7 ? "week" : "custom",
    from_date: initial?.countdown_days == null ? "" : addDays(initial.event_date, -initial.countdown_days),
  }));
  const types = useLoader(loadEventTypes, "event-types");
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setF((s) => ({ ...s, [k]: v }));

  const setRepeats = (repeats) => setF((s) => {
    // Its own dates, first or latest, unless others were picked.
    const [was, next] = repeats ? [shown, initial] : [initial, shown];
    const moves = shown?.first && s.event_date === was.event_date && s.end_date === (was.end_date ?? "");
    if (!moves) return { ...s, repeats };
    const from_date = s.from_date && addDays(s.from_date, daysBetween(was.event_date, next.event_date));
    return { ...s, repeats, event_date: next.event_date, end_date: next.end_date ?? "", from_date };
  });
  // The countdown's own date, if it has one, and how long before the event that is.
  const fromDate = f.from === "custom" ? f.from_date : f.from === "week" && f.event_date ? addDays(f.event_date, -7) : "";
  const daysBefore = fromDate && f.event_date ? Math.max(0, daysBetween(fromDate, f.event_date)) : null;
  const days = f.event_date ? eventLength(f) : 1;
  const tooLong = f.repeats && days > repeatOf(f).longest;

  const missing = [
    !f.name.trim() && "a name",
    !f.event_date && "a date",
    f.event_end_time && !f.event_time && "a start time",
    f.from === "custom" && !f.from_date && "a countdown start date",
  ].filter(Boolean);
  const valid = missing.length === 0 && !tooLong;

  const submit = async (e) => {
    e.preventDefault();
    if (!valid || saving) return;
    const countdown_from = f.from === "keep" ? (f.repeats ? initial : shown).countdown_from : countdownFromChoice(f.from, fromDate);
    const values = {
      name: f.name.trim(),
      description: f.description.trim(),
      event_date: f.event_date,
      end_date: f.end_date,
      event_time: f.event_time,
      event_end_time: f.event_end_time,
      repeats: f.repeats,
      countdown_from,
      countdown_days: f.from === "keep" ? null : daysBefore,
      type_id: f.type_id,
    };
    if (new Date(countdown_from) >= nextStart(values) && f.from !== "keep") {
      toast("The countdown has to start before the event.");
      return;
    }
    setSaving(true);
    const ok = await onSubmit(values);
    setSaving(false);
    if (ok && !editing) {
      setF({ name: "", description: "", event_date: "", end_date: "", event_time: "", event_end_time: "", type_id: null, repeats: null, from: "now", from_date: "" });
    }
  };

  return (
    <form className="form event-form" onSubmit={submit}>
      <label className="field">Event name
        <input value={f.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Trip to Goa" autoFocus />
      </label>
      {types.data?.length > 0 && (
        <div className="field"><span>Type <span className="optional">its colour, icon and animation</span></span>
          <div className="type-chips" role="radiogroup" aria-label="Type">
            {[null, ...types.data].map((t) => {
              const on = f.type_id === (t?.id ?? null);
              return (
                <button key={t?.id ?? "none"} type="button" role="radio" aria-checked={on} className={`chip ${on ? "on" : ""}`}
                  style={t && { "--et": typeColor(t) }} onClick={() => set("type_id", t?.id ?? null)}>
                  {t && <Icon name={typeIcon(t)} size={15} />} {t ? t.name : "No type"}
                </button>
              );
            })}
          </div>
        </div>
      )}
      <div className="field"><span>Description <span className="optional">optional</span></span>
        <MarkdownField rows={2} value={f.description} onChange={(v) => set("description", v)} placeholder="What's happening?" ariaLabel="Event description" />
      </div>
      <div className="field"><span>Event dates <span className="optional">one day or a range</span></span>
        <DateRangePicker required label="Event dates" start={f.event_date} end={f.end_date}
          onChange={({ start, end }) => setF((s) => ({ ...s, event_date: start, end_date: end }))} placeholder="Pick a date or range" />
      </div>
      <div className="field"><span>Time <span className="optional">optional</span></span>
        <TimeRange event task={{ date: f.event_date, due_date: f.end_date, task_time: f.event_time, task_end_time: f.event_end_time }}
          onChange={({ task_time, task_end_time }) => setF((s) => ({ ...s, event_time: task_time, event_end_time: task_end_time }))} />
      </div>
      <div className="field"><span>Repeat</span>
        <div className="choice-row" role="radiogroup" aria-label="Repeat">
          {[{ value: null, label: "Never" }, ...REPEATS].map((r) => (
            <button key={r.label} type="button" role="radio" aria-checked={f.repeats === r.value} disabled={f.repeats !== r.value && days > r.longest}
              className={`chip ${f.repeats === r.value ? "on" : ""}`} onClick={() => setRepeats(r.value)}>
              {r.label}
            </button>
          ))}
        </div>
        {tooLong
          ? <span className="muted small field-hint">An event over {days} days can't repeat {repeatOf(f).every.toLowerCase()}. Pick fewer days or another repeat.</span>
          : f.repeats && f.event_date && <span className="muted small field-hint">{repeatText(f)}. {daysBefore === null || daysBefore >= repeatOf(f).longest
            ? "The next countdown starts when the last one is over."
            : `Each countdown starts ${daysBefore === 7 ? "a week" : daysBefore === 1 ? "a day" : `${daysBefore} days`} before.`}</span>}
      </div>
      <div className="field">Countdown starts
        <div className="choice-row" role="radiogroup" aria-label="Countdown starts">
          {CHOICES.map((c) => (
            <button key={c.value} type="button" role="radio" aria-checked={f.from === c.value}
              className={`chip ${f.from === c.value ? "on" : ""}`} onClick={() => set("from", c.value)}>
              {c.label}
            </button>
          ))}
        </div>
        {f.from === "keep" && (
          <span className="muted small field-hint">Started {formatDate(localDate(new Date(shown.countdown_from)))}. Pick another option to change it.</span>
        )}
        {f.from === "week" && !f.event_date && <span className="muted small field-hint">Pick the event's date to see it.</span>}
        {(f.from === "custom" || fromDate) && (
          <DateRangePicker mode="single" required label="Countdown start date" start={fromDate}
            onChange={({ start }) => setF((s) => ({ ...s, from: "custom", from_date: start }))} placeholder="Pick a start date" />
        )}
      </div>
      <div className="form-foot">
        {missing.length > 0 && <p className="form-hint">Add {missing.join(" and ").replace(/ and (?=.* and )/g, ", ")} to save.</p>}
        <div className="actions">
          {onCancel && <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>}
          <button className="btn btn-primary" disabled={!valid || saving}>
            {!editing && <Icon name="plus" size={18} />} {submitLabel}
          </button>
        </div>
      </div>
    </form>
  );
}
