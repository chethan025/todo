import { useState } from "react";
import TaskForm from "./TaskForm";
import TaskNotes from "./TaskNotes";
import Markdown from "./Markdown";
import Icon from "./Icon";
import { noteCount, setTaskNote } from "../lib/api";
import { checklistProgress } from "../lib/markdown";

// What opens under a task row. For a project todo: its description, a pencil
// to edit the task, and its notes. For any other task: the edit form.
export default function TaskPanel({ task, projects, onSave, onDelete, onNotesChanged, tagSuggestions }) {
  const isProjectTask = Boolean(task.project_id);
  const [editing, setEditing] = useState(false);
  const count = noteCount(task);
  const progress = checklistProgress(task.note);

  const deleteButton = (
    <button type="button" className="btn btn-danger" onClick={async () => {
      if (window.confirm(`Delete "${task.title}"?`)) await onDelete();
    }}>
      <Icon name="trash" size={16} /> Delete
    </button>
  );

  if (!isProjectTask) {
    return <TaskForm initial={task} projects={projects} submitLabel="Save" onSubmit={onSave}>{deleteButton}</TaskForm>;
  }

  if (editing) {
    return (
      <div className="task-panel-body">
        <div className="panel-section-head">
          <h3>Edit todo</h3>
        </div>
        <TaskForm initial={task} projects={projects} submitLabel="Save" tagSuggestions={tagSuggestions}
          onSubmit={async (v) => {
            const ok = await onSave(v);
            if (ok) setEditing(false);
            return ok;
          }}>
          {deleteButton}
          <button type="button" className="btn btn-ghost" onClick={() => setEditing(false)}>Cancel</button>
        </TaskForm>
      </div>
    );
  }

  return (
    <div className="task-panel-body">
      <section className="panel-section">
        <div className="panel-section-head">
          <h3>Description</h3>
          {progress && (
            <span className={`checklist-progress ${progress.done === progress.total ? "complete" : ""}`}>
              <span className="checklist-progress-text">{progress.done} of {progress.total} done</span>
              <span className="checklist-bar" aria-hidden="true"><span style={{ width: `${(progress.done / progress.total) * 100}%` }} /></span>
            </span>
          )}
          <button type="button" className="icon-btn sm" aria-label="Edit todo" title="Edit todo" onClick={() => setEditing(true)}>
            <Icon name="edit" size={16} />
          </button>
        </div>
        {task.note
          ? <Markdown text={task.note} className="task-desc" onChange={async (next) => {
            const ok = await setTaskNote(task.id, next);
            if (ok) onNotesChanged?.();
            return ok;
          }} />
          : <p className="muted small">No description. <button type="button" className="link-btn" onClick={() => setEditing(true)}>Add one</button></p>}
      </section>
      <section className="panel-section">
        <div className="panel-section-head">
          <h3>Notes{count ? <span className="count">{count}</span> : null}</h3>
        </div>
        <TaskNotes taskId={task.id} onChanged={onNotesChanged} />
      </section>
    </div>
  );
}
