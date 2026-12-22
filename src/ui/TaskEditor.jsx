import { useState } from "react";
import Modal from "./Modal";
import Checkbox from "./Checkbox";
import Icon from "./Icon";
import Skeleton from "./Skeleton";
import StatusPicker from "./StatusPicker";
import StartDuePicker from "./StartDuePicker";
import TimeField from "./TimeField";
import TagInput from "./TagInput";
import TaskNotes from "./TaskNotes";
import { ProjectTag } from "./TaskBits";
import { InlineTitle, InlineDescription } from "./InlineEdit";
import useLoader from "../hooks/useLoader";
import { loadTaskNote, patchTask, noteCount, withDone, withStatus } from "../lib/api";
import { checklistProgress } from "../lib/markdown";

// The description's checklist bar: blue up to 20% done, yellow up to 80%,
// green from there to 100%.
const progressTone = ({ done, total }) => {
  const pct = (done / total) * 100;
  if (pct >= 100) return "complete";
  if (pct <= 20) return "tone-start";
  if (pct <= 80) return "tone-mid";
  return "tone-end";
};
import { completedText } from "../lib/date";

// A task opened from a list, in a modal. Everything is edited in place:
// click the title or the description to change it; the status pill, the
// Start → Due dates and time, the project and the tags save as soon as they change.
// There's one status control (the pill at the top). Delete sits apart, in
// red, in the bottom-left corner; it deletes straight away and the toast
// offers Undo.
// - task: the row from the list (the description is loaded here)
// - projects: offer a project picker (not on a project's own page)
// - onChanged(): the list should reload; onToggle(task, done), onDelete()
export default function TaskEditor({ task: listTask, projects, tagSuggestions, onChanged, onToggle, onDelete, onClose }) {
  const [task, setTask] = useState(listTask);
  const note = useLoader(() => loadTaskNote(listTask.id), `note:${listTask.id}`);
  const description = note.data ?? "";
  const progress = note.data ? checklistProgress(note.data) : null;
  const count = noteCount(listTask);

  // Save some fields; show them at once, put them back if saving fails.
  const save = async (fields, label) => {
    const before = task;
    setTask((t) => ("status" in fields ? withStatus({ ...t, ...fields }, fields.status) : { ...t, ...fields }));
    const ok = await patchTask(before, fields, label);
    if (ok) onChanged();
    else setTask(before);
    return ok;
  };

  const project = projects?.find((p) => p.id === task.project_id) ?? listTask.project;

  return (
    <Modal size="lg" onClose={onClose} ariaLabel={`Task: ${task.title}`} className="task-editor"
      title={
        <div className="editor-title">
          <Checkbox checked={task.completed} label={`Mark "${task.title}" ${task.completed ? "not done" : "done"}`}
            onChange={(d) => { setTask((t) => withDone(t, d)); onToggle(task, d); }} />
          <InlineTitle value={task.title} onSave={(title) => save({ title }, "Title edited")} />
        </div>
      }
      footer={
        <>
          <button type="button" className="btn btn-danger-solid" onClick={() => { onDelete(); onClose(); }}>
            <Icon name="trash" size={16} /> Delete
          </button>
          <span className="spacer" />
          <button type="button" className="btn btn-primary" onClick={onClose}>Done</button>
        </>
      }>
      <dl className="editor-props">
        <dt>Status</dt>
        <dd><StatusPicker value={task.status} onChange={(status) => save({ status }, "Status changed")} /></dd>

        {projects ? (
          <>
            <dt><label htmlFor={`project-${task.id}`}>Project</label></dt>
            <dd>
              <select id={`project-${task.id}`} value={task.project_id ?? ""}
                onChange={(e) => save({ project_id: e.target.value }, "Project changed")}>
                <option value="">No project</option>
                {projects.filter((p) => !p.hidden || p.id === task.project_id).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </dd>
          </>
        ) : project ? (
          <>
            <dt>Project</dt>
            <dd><ProjectTag project={project} /></dd>
          </>
        ) : null}

        <dt>Dates</dt>
        <dd><StartDuePicker date={task.date ?? ""} due={task.due_date ?? ""}
          onChange={({ date, due_date }) => save({ date, due_date, ...(date || due_date ? null : { task_time: "" }) }, "Dates changed")} /></dd>

        {(task.date || task.due_date) && (
          <>
            <dt><label htmlFor={`time-${task.id}`}>{task.date && task.due_date && task.due_date !== task.date ? "Due time" : "Time"}</label></dt>
            <dd><TimeField id={`time-${task.id}`} settle value={task.task_time?.slice(0, 5) ?? ""}
              onChange={(task_time) => save({ task_time }, "Time changed")} /></dd>
          </>
        )}

        {task.project_id && (
          <>
            <dt>Tags</dt>
            <dd><TagInput value={task.tags ?? []} suggestions={tagSuggestions}
              onChange={(tags) => save({ tags }, "Tags changed")} /></dd>
          </>
        )}

        {task.completed && (
          <>
            <dt>Done</dt>
            <dd className="muted small">{completedText(task.completed_at)}</dd>
          </>
        )}
      </dl>

      <section className="panel-section">
        <div className="panel-section-head">
          <h3>Description</h3>
          {progress && (
            <span className={`checklist-progress ${progressTone(progress)}`}>
              <span className="checklist-progress-text">{progress.done} of {progress.total} done</span>
              <span className="checklist-bar" aria-hidden="true"><span style={{ width: `${(progress.done / progress.total) * 100}%` }} /></span>
            </span>
          )}
        </div>
        {note.loading ? <Skeleton rows={1} /> : (
          <InlineDescription value={description} onSave={async (next) => {
            note.setData(() => next);
            const ok = await save({ note: next }, "Description edited");
            if (!ok) note.reload();
            return ok;
          }} />
        )}
      </section>

      <section className="panel-section">
        <div className="panel-section-head">
          <h3>Notes{count ? <span className="count">{count}</span> : null}</h3>
        </div>
        <TaskNotes taskId={task.id} onChanged={onChanged} />
      </section>
    </Modal>
  );
}
