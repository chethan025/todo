import { useState } from "react";
import Icon from "./Icon";
import MarkdownField from "./MarkdownField";
import TagInput from "./TagInput";
import StatusPicker from "./StatusPicker";
import StartDuePicker from "./StartDuePicker";
import TimeRange from "./TimeRange";
import { isOneDay, keepTimes } from "../lib/date";

const CREATE_PROJECT = "__create__";

// The one form for adding a task anywhere (shown in a modal). Every page
// uses it and only hides what doesn't apply:
// - kind "task" (default): title, status, Start → Due (and the
//   times, once there's a day), project, tags,
//   description. kind "reminder": title and description only.
// - projects: show a project picker (with "Create project…") when given;
//   inProject: the task goes into the current project (tags always shown)
// - requireDate: a start or due date is required (Scheduled)
// - initial: starting values (e.g. the title typed in the quick-add bar)
// - onSubmit(values) returns true on success
// The Add button stays disabled until the form is complete, and says what's
// missing underneath.
export default function TaskForm({ kind = "task", initial, projects, inProject = false, requireDate = false, submitLabel, onSubmit, onCancel, tagSuggestions }) {
  const [f, setF] = useState(() => ({
    title: "", status: "", note: "", date: "", due_date: "", task_time: "", task_end_time: "", project_id: "", tags: [],
    ...initial,
  }));
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const isTask = kind === "task";
  const hasDay = Boolean(f.date || f.due_date);
  const showTags = isTask && (inProject || Boolean(f.project_id));

  const missing = [
    !f.title.trim() && "a title",
    isTask && requireDate && !f.date && !f.due_date && "a date",
  ].filter(Boolean);
  const valid = missing.length === 0;

  const submit = async (e) => {
    e.preventDefault();
    if (!valid || saving) return;
    setSaving(true);
    const ok = await onSubmit({ ...f, title: f.title.trim(), note: f.note.trim(), tags: showTags ? f.tags : [] });
    setSaving(false);
    if (ok) onCancel?.();
  };

  return (
    <form className="form task-form" onSubmit={submit} aria-busy={saving}>
      <label className="field">Title
        <input value={f.title} onChange={set("title")} placeholder={isTask ? "What needs doing?" : "e.g. Call the bank"} autoFocus />
      </label>

      {isTask && (
        <div className="row-fields">
          <div className="field">
            <span>Status <span className="optional">optional</span></span>
            <div><StatusPicker value={f.status} onChange={(status) => setF((s) => ({ ...s, status: status ?? "" }))} /></div>
          </div>
          {projects && (
            <label className="field"><span>Project <span className="optional">optional</span></span>
              <select value={f.project_id}
                onChange={(e) => {
                  if (e.target.value === CREATE_PROJECT) window.location.hash = "#/projects/new";
                  else setF((s) => ({ ...s, project_id: e.target.value }));
                }}>
                <option value="">No project</option>
                {projects.filter((p) => !p.hidden || p.id === f.project_id).map((p) => <option key={p.id} value={p.id}>{p.starred ? "★ " : ""}{p.name}</option>)}
                <option value={CREATE_PROJECT}>+ Create project…</option>
              </select>
            </label>
          )}
        </div>
      )}

      {isTask && (
        <div className="field">
          <span>Dates <span className="optional">{requireDate ? "a day, or Start → Due" : "a day, or Start → Due (optional)"}</span></span>
          <StartDuePicker date={f.date} due={f.due_date} required={requireDate}
            onChange={({ date, due_date }) => setF((s) => ({ ...s, date, due_date, ...keepTimes({ ...s, date, due_date }) }))} />
        </div>
      )}

      {isTask && hasDay && (
        <div className="field"><span>{isOneDay(f) ? "Time" : "Times"} <span className="optional">optional</span></span>
          <TimeRange task={f} onChange={(times) => setF((s) => ({ ...s, ...times }))} />
        </div>
      )}

      {showTags && (
        <div className="field">
          <span>Tags <span className="optional">optional</span></span>
          <TagInput value={f.tags} onChange={(tags) => setF((s) => ({ ...s, tags }))} suggestions={tagSuggestions} />
        </div>
      )}

      <div className="field"><span>Description <span className="optional">optional</span></span>
        <MarkdownField rows={2} tall value={f.note} onChange={(note) => setF((s) => ({ ...s, note }))} placeholder="Details" ariaLabel="Description" />
      </div>

      <div className="form-foot">
        {!valid && <p className="form-hint" id="task-form-hint">Add {missing.join(" and ")} to save.</p>}
        <div className="actions">
          {onCancel && <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>}
          <button className="btn btn-primary" disabled={!valid || saving} aria-describedby={valid ? undefined : "task-form-hint"}>
            <Icon name="plus" size={18} /> {submitLabel}
          </button>
        </div>
      </div>
    </form>
  );
}
