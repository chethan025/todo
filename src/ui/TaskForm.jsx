import { useState } from "react";
import Icon from "./Icon";
import DateRangePicker from "./DateRangePicker";
import MarkdownField from "./MarkdownField";
import TagInput from "./TagInput";
import StatusPicker from "./StatusPicker";

const EMPTY = { title: "", status: "", note: "", date: "", end_date: "", due_date: "", project_id: "", tags: [] };
const CREATE_PROJECT = "__create__";

// Form for a new or existing task.
// - projects: show a project picker (with "Create project…") when given
// - requireDate: the From date is required (Scheduled); otherwise optional
// - tagSuggestions: existing tags to offer in the Tags box
// - onSubmit(values) returns true on success; a new-task form then clears
export default function TaskForm({ initial, projects, requireDate = false, defaultDate = "", submitLabel, onSubmit, children, tagSuggestions }) {
  const editing = Boolean(initial);
  const [f, setF] = useState(() => ({
    ...EMPTY,
    date: defaultDate,
    ...(initial && {
      title: initial.title,
      status: initial.status ?? "",
      note: initial.note ?? "",
      date: initial.date ?? "",
      end_date: initial.end_date && initial.end_date !== initial.date ? initial.end_date : "",
      due_date: initial.due_date ?? "",
      project_id: initial.project_id ?? "",
      tags: initial.tags ?? [],
    }),
  }));
  // Keep the default start date in step with the day being viewed.
  const [lastDefault, setLastDefault] = useState(defaultDate);
  if (!editing && defaultDate !== lastDefault) {
    setLastDefault(defaultDate);
    setF((s) => ({ ...s, date: defaultDate, end_date: s.end_date && s.end_date < defaultDate ? "" : s.end_date }));
  }

  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const valid = f.title.trim() && (!requireDate || f.date);
  // Due dates and tags belong to project todos: on a project page (no
  // picker) always, elsewhere once a project is picked.
  const showDue = !projects || Boolean(f.project_id);

  const submit = async (e) => {
    e.preventDefault();
    if (!valid || saving) return;
    if (f.end_date && !f.date) {
      window.dispatchEvent(new CustomEvent("app:toast", { detail: "Pick a start date for the range." }));
      return;
    }
    if (f.end_date && f.end_date < f.date) {
      window.dispatchEvent(new CustomEvent("app:toast", { detail: "The end date can't be before the start date." }));
      return;
    }
    setSaving(true);
    const ok = await onSubmit({ ...f, title: f.title.trim(), note: f.note.trim(), due_date: showDue ? f.due_date : "", tags: showDue ? f.tags : [] });
    setSaving(false);
    if (ok && !editing) setF((s) => ({ ...EMPTY, date: requireDate ? s.date : "", project_id: s.project_id }));
  };

  return (
    <form className="form" onSubmit={submit} aria-busy={saving}>
      <label className="field">Title
        <input value={f.title} onChange={set("title")} placeholder="What needs doing?" />
      </label>
      <div className="field">
        <span>Status <span className="optional">optional</span></span>
        <div><StatusPicker value={f.status} onChange={(status) => setF((s) => ({ ...s, status: status ?? "" }))} /></div>
      </div>
      <div className="field">Description
        <MarkdownField rows={2} tall value={f.note} onChange={(note) => setF((s) => ({ ...s, note }))} placeholder="Details (optional)" ariaLabel="Description" />
      </div>

      {projects && (
        <label className="field"><span>Project <span className="optional">optional</span></span>
          <select
            value={f.project_id}
            onChange={(e) => {
              if (e.target.value === CREATE_PROJECT) window.location.hash = "#/projects/new";
              // No project, no due date.
              else setF((s) => ({ ...s, project_id: e.target.value, due_date: e.target.value ? s.due_date : "" }));
            }}
          >
            <option value="">No project</option>
            {projects.filter((p) => !p.hidden || p.id === f.project_id).map((p) => <option key={p.id} value={p.id}>{p.starred ? "★ " : ""}{p.name}</option>)}
            <option value={CREATE_PROJECT}>+ Create project…</option>
          </select>
        </label>
      )}

      <div className="field">
        <span>{requireDate ? "Dates" : "Todo dates"} <span className="optional">{requireDate ? "one day or a range" : "optional"}</span></span>
        <DateRangePicker
          label={requireDate ? "Dates" : "Todo dates"}
          start={f.date}
          end={f.end_date}
          required={requireDate}
          onChange={({ start, end }) => setF((s) => ({ ...s, date: start, end_date: end }))}
        />
      </div>
      {showDue && <div className="field">
        <span>Due date <span className="optional">optional</span></span>
        <DateRangePicker
          mode="single"
          label="Due date"
          start={f.due_date}
          onChange={({ start }) => setF((s) => ({ ...s, due_date: start }))}
        />
      </div>}

      {showDue && <div className="field">
        <span>Tags <span className="optional">optional</span></span>
        <TagInput value={f.tags} onChange={(tags) => setF((s) => ({ ...s, tags }))} suggestions={tagSuggestions} />
      </div>}

      <div className="actions">
        {children}
        <button className={`btn btn-primary ${editing ? "" : "btn-block"}`} disabled={!valid || saving}>
          {!editing && <Icon name="plus" size={18} />} {submitLabel}
        </button>
      </div>
    </form>
  );
}
