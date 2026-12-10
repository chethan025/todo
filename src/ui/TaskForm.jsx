import { useState } from "react";
import Icon from "./Icon";
import PickerInput from "./PickerInput";

const EMPTY = { title: "", note: "", date: "", end_date: "", due_date: "", project_id: "" };
const CREATE_PROJECT = "__create__";

// Form for a new or existing task.
// - projects: show a project picker (with "Create project…") when given
// - requireDate: the From date is required (Scheduled); otherwise optional
// - onSubmit(values) returns true on success; a new-task form then clears
export default function TaskForm({ initial, projects, requireDate = false, defaultDate = "", submitLabel, onSubmit, children }) {
  const editing = Boolean(initial);
  const [f, setF] = useState(() => ({
    ...EMPTY,
    date: defaultDate,
    ...(initial && {
      title: initial.title,
      note: initial.note ?? "",
      date: initial.date ?? "",
      end_date: initial.end_date && initial.end_date !== initial.date ? initial.end_date : "",
      due_date: initial.due_date ?? "",
      project_id: initial.project_id ?? "",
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
    const ok = await onSubmit({ ...f, title: f.title.trim(), note: f.note.trim() });
    setSaving(false);
    if (ok && !editing) setF((s) => ({ ...EMPTY, date: requireDate ? s.date : "", project_id: s.project_id }));
  };

  return (
    <form className="form" onSubmit={submit} aria-busy={saving}>
      <label className="field">Title
        <input value={f.title} onChange={set("title")} placeholder="What needs doing?" />
      </label>
      <label className="field">Description
        <textarea rows={2} value={f.note} onChange={set("note")} placeholder="Details (optional)" />
      </label>

      {projects && (
        <label className="field"><span>Project <span className="optional">optional</span></span>
          <select
            value={f.project_id}
            onChange={(e) => {
              if (e.target.value === CREATE_PROJECT) window.location.hash = "#/projects/new";
              else set("project_id")(e);
            }}
          >
            <option value="">No project</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.starred ? "★ " : ""}{p.name}</option>)}
            <option value={CREATE_PROJECT}>+ Create project…</option>
          </select>
        </label>
      )}

      <div className="row-2">
        <label className="field">
          <span>{requireDate ? "From" : "Todo date"} {!requireDate && <span className="optional">optional</span>}</span>
          <PickerInput type="date" value={f.date} onChange={(e) => {
            const date = e.target.value;
            setF((s) => ({ ...s, date, end_date: s.end_date && s.end_date < date ? "" : s.end_date }));
          }} />
        </label>
        <label className="field"><span>To <span className="optional">optional</span></span>
          <PickerInput type="date" value={f.end_date} min={f.date || undefined} disabled={!f.date} onChange={set("end_date")} />
        </label>
      </div>
      <label className="field"><span>Due date <span className="optional">optional</span></span>
        <PickerInput type="date" value={f.due_date} onChange={set("due_date")} />
      </label>

      <div className="actions">
        {children}
        <button className={`btn btn-primary ${editing ? "" : "btn-block"}`} disabled={!valid || saving}>
          {!editing && <Icon name="plus" size={18} />} {submitLabel}
        </button>
      </div>
    </form>
  );
}
