import { useState } from "react";
import Icon from "./Icon";
import DateRangePicker from "./DateRangePicker";
import PickerInput from "./PickerInput";
import MarkdownField from "./MarkdownField";
import { countdownFromChoice, eventStart } from "../lib/events";
import { formatDate, localDate } from "../lib/date";

const CHOICES = [
  { value: "now", label: "Now" },
  { value: "tomorrow", label: "Tomorrow" },
  { value: "custom", label: "Custom date" },
];

const toast = (text) => window.dispatchEvent(new CustomEvent("app:toast", { detail: text }));

// Form for a new or existing event.
// "Countdown starts" decides when the event moves from Upcoming to Ongoing:
// now, tomorrow, or on a chosen date. Editing keeps the current start
// unless another choice is picked.
// onSubmit(values) returns true on success; a new-event form then clears.
// defaults: a new event's starting date and time (e.g. from the calendar).
export default function EventForm({ initial, defaults, defaultName = "", submitLabel, onSubmit, onCancel }) {
  const editing = Boolean(initial);
  const [f, setF] = useState(() => ({
    name: initial?.name ?? defaultName,
    description: initial?.description ?? "",
    event_date: initial?.event_date ?? defaults?.event_date ?? "",
    end_date: initial?.end_date ?? "",
    event_time: initial?.event_time?.slice(0, 5) ?? defaults?.event_time ?? "",
    from: editing ? "keep" : "now",
    from_date: "",
  }));
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setF((s) => ({ ...s, [k]: v }));

  const missing = [
    !f.name.trim() && "a name",
    !f.event_date && "a date",
    f.from === "custom" && !f.from_date && "a countdown start date",
  ].filter(Boolean);
  const valid = missing.length === 0;

  const submit = async (e) => {
    e.preventDefault();
    if (!valid || saving) return;
    const countdown_from = f.from === "keep" ? initial.countdown_from : countdownFromChoice(f.from, f.from_date);
    const values = {
      name: f.name.trim(),
      description: f.description.trim(),
      event_date: f.event_date,
      end_date: f.end_date,
      event_time: f.event_time,
      countdown_from,
    };
    if (new Date(countdown_from) >= eventStart(values) && f.from !== "keep") {
      toast("The countdown has to start before the event.");
      return;
    }
    setSaving(true);
    const ok = await onSubmit(values);
    setSaving(false);
    if (ok && !editing) {
      setF({ name: "", description: "", event_date: "", end_date: "", event_time: "", from: "now", from_date: "" });
    }
  };

  return (
    <form className="form event-form" onSubmit={submit}>
      <label className="field">Event name
        <input value={f.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Trip to Goa" autoFocus />
      </label>
      <div className="field"><span>Description <span className="optional">optional</span></span>
        <MarkdownField rows={2} value={f.description} onChange={(v) => set("description", v)} placeholder="What's happening?" ariaLabel="Event description" />
      </div>
      <div className="field"><span>Event dates <span className="optional">one day or a range</span></span>
        <DateRangePicker required label="Event dates" start={f.event_date} end={f.end_date}
          onChange={({ start, end }) => setF((s) => ({ ...s, event_date: start, end_date: end }))} placeholder="Pick a date or range" />
      </div>
      <label className="field"><span>{f.end_date && f.end_date !== f.event_date ? "Start time" : "Time"} <span className="optional">optional</span></span>
        <PickerInput type="time" value={f.event_time} onChange={(e) => set("event_time", e.target.value)} placeholder="All day" />
      </label>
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
          <span className="muted small field-hint">Started {formatDate(localDate(new Date(initial.countdown_from)))}. Pick another option to change it.</span>
        )}
        {f.from === "custom" && (
          <DateRangePicker mode="single" required label="Countdown start date" start={f.from_date}
            onChange={({ start }) => set("from_date", start)} placeholder="Pick a start date" />
        )}
      </div>
      <div className="form-foot">
        {!valid && <p className="form-hint">Add {missing.join(" and ").replace(/ and (?=.* and )/g, ", ")} to save.</p>}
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
