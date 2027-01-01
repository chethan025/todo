import { useState } from "react";
import Modal from "./Modal";
import Checkbox from "./Checkbox";
import Icon from "./Icon";
import Skeleton from "./Skeleton";
import TaskDetails from "./TaskDetails";
import TaskNotes from "./TaskNotes";
import { InlineTitle, InlineDescription } from "./InlineEdit";
import useLoader from "../hooks/useLoader";
import { loadTaskNote, noteCount } from "../lib/api";
import { editTask, removeTask, tasksChanged, tickTask } from "../lib/changes";
import { checklistProgress } from "../lib/markdown";
import { withDone, withStatus } from "../lib/status";
import LoadFailed from "./LoadFailed";

// The description's checklist bar: blue up to 20% done, yellow up to 80%,
// green from there to 100%.
const progressTone = ({ done, total }) => {
  const pct = (done / total) * 100;
  if (pct >= 100) return "complete";
  if (pct <= 20) return "tone-start";
  if (pct <= 80) return "tone-mid";
  return "tone-end";
};

// A task opened from a list, in a modal. Click the title or the description to
// change it; the pencil beside the details (TaskDetails) does so for the
// status, project, dates, times and tags. Delete sits apart, in
// red, in the bottom-left corner; it deletes straight away and the toast
// offers Undo.
// - task: the row from the list (the description is loaded here)
// - projects: offer a project picker (not on a project's own page)
export default function TaskEditor({ task: listTask, projects, tagSuggestions, onClose }) {
  const [task, setTask] = useState(listTask);
  const note = useLoader(() => loadTaskNote(listTask.id), `note:${listTask.id}`);
  const description = note.data ?? "";
  const progress = note.data ? checklistProgress(note.data) : null;
  const count = noteCount(listTask);

  // Save some fields; show them at once, put them back if saving fails.
  const save = async (fields, label) => {
    const before = task;
    setTask((t) => ("status" in fields ? withStatus({ ...t, ...fields }, fields.status) : { ...t, ...fields }));
    const ok = await editTask(before, fields, label);
    if (!ok) setTask(before);
    return ok;
  };

  const project = projects?.find((p) => p.id === task.project_id) ?? listTask.project;

  return (
    <Modal size="lg" onClose={onClose} ariaLabel={`Task: ${task.title}`} className="task-editor"
      title={
        <div className="editor-title">
          <Checkbox checked={task.completed} label={`Mark "${task.title}" ${task.completed ? "not done" : "done"}`}
            onChange={(d) => { setTask((t) => withDone(t, d)); tickTask(task, d); }} />
          <InlineTitle value={task.title} onSave={(title) => save({ title }, "Title edited")} />
        </div>
      }
      footer={
        <>
          <button type="button" className="btn btn-danger-solid" onClick={() => { removeTask(task.id); onClose(); }}>
            <Icon name="trash" size={16} /> Delete
          </button>
          <span className="spacer" />
          <button type="button" className="btn btn-primary" onClick={onClose}>Done</button>
        </>
      }>
      <TaskDetails task={task} project={project} projects={projects} tagSuggestions={tagSuggestions} save={save} />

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
        {note.loading ? <Skeleton rows={1} /> : note.failed ? <LoadFailed loader={note} /> : (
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
        <TaskNotes taskId={task.id} onChanged={tasksChanged} />
      </section>
    </Modal>
  );
}
