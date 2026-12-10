import { useState } from "react";
import TaskForm from "./TaskForm";
import TaskNotes from "./TaskNotes";
import Icon from "./Icon";
import { noteCount } from "../lib/api";

// What opens under a task row: for a project todo, "Notes" and "Edit task"
// tabs; for any other task, just the edit form.
export default function TaskPanel({ task, projects, onSave, onDelete, onNotesChanged }) {
  const isProjectTask = Boolean(task.project_id);
  const [tab, setTab] = useState(isProjectTask ? "notes" : "edit");
  const count = noteCount(task);

  const form = (
    <TaskForm initial={task} projects={projects} submitLabel="Save" onSubmit={onSave}>
      <button type="button" className="btn btn-danger" onClick={async () => {
        if (window.confirm(`Delete "${task.title}"?`)) await onDelete();
      }}>
        <Icon name="trash" size={16} /> Delete
      </button>
    </TaskForm>
  );

  if (!isProjectTask) return form;

  return (
    <div className="task-panel-tabs">
      <div className="segmented" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "notes"} className={tab === "notes" ? "on" : ""} onClick={() => setTab("notes")}>
          Notes{count ? ` (${count})` : ""}
        </button>
        <button type="button" role="tab" aria-selected={tab === "edit"} className={tab === "edit" ? "on" : ""} onClick={() => setTab("edit")}>
          Edit task
        </button>
      </div>
      {tab === "notes" ? <TaskNotes taskId={task.id} onChanged={onNotesChanged} /> : form}
    </div>
  );
}
