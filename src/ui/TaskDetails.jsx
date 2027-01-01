import { useState } from "react";
import Icon from "./Icon";
import StatusPicker from "./StatusPicker";
import StartDuePicker from "./StartDuePicker";
import TimeRange from "./TimeRange";
import TagInput from "./TagInput";
import { ProjectTag } from "./TaskBits";
import { completedText, keepTimes, taskDateText } from "../lib/date";
import "../styles/task-details.css";

// A task's status, project, dates, time and tags. The status can always be
// changed; the others are short lines, only those that are set, until the
// pencil turns them into fields. Everything saves as soon as it changes; the
// tick turns the fields back into lines.
// - save(fields, label): as in TaskEditor
// - project: the task's own; projects: offer a picker
export default function TaskDetails({ task, project, projects, tagSuggestions, save }) {
  const [editing, setEditing] = useState(false);
  const tags = task.tags ?? [];
  const dated = task.date || task.due_date;
  const label = editing ? "Done editing details" : "Edit details";

  const done = task.completed && ["Done", <span key="done" className="muted small">{completedText(task.completed_at)}</span>];
  const status = ["Status", <StatusPicker key="status" value={task.status} onChange={(next) => save({ status: next }, "Status changed")} />];
  const lines = editing ? [
    status,
    projects ? [<label key="label" htmlFor={`project-${task.id}`}>Project</label>, (
      <select key="project" id={`project-${task.id}`} value={task.project_id ?? ""}
        onChange={(e) => save({ project_id: e.target.value }, "Project changed")}>
        <option value="">No project</option>
        {projects.filter((p) => !p.hidden || p.id === task.project_id).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
    )] : project && ["Project", <ProjectTag key="project" project={project} />],
    ["Dates", <StartDuePicker key="dates" date={task.date ?? ""} due={task.due_date ?? ""}
      onChange={({ date, due_date }) => save({ date, due_date, ...keepTimes({ ...task, date, due_date }) }, "Dates changed")} />],
    dated && ["Time", <TimeRange key="time" task={task} onChange={(times) => save(times, "Time changed")} />],
    task.project_id && ["Tags", <TagInput key="tags" value={tags} suggestions={tagSuggestions}
      onChange={(next) => save({ tags: next }, "Tags changed")} />],
    done,
  ] : [
    status,
    project && ["Project", <ProjectTag key="project" project={project} />],
    dated && ["Dates", taskDateText(task)],
    tags.length > 0 && ["Tags", <span key="tags" className="task-details-tags">{tags.map((t) => <span key={t} className="todo-tag">#{t}</span>)}</span>],
    done,
  ];

  return (
    <div className={`task-details ${editing ? "" : "is-info"}`}>
      <dl className="editor-props">
        {lines.filter(Boolean).map(([name, value], i) => [<dt key={`t${i}`}>{name}</dt>, <dd key={`d${i}`}>{value}</dd>])}
      </dl>
      <button type="button" className="icon-btn sm" aria-label={label} title={label} aria-pressed={editing}
        onClick={() => setEditing(!editing)}>
        <Icon name={editing ? "check" : "edit"} size={16} />
      </button>
    </div>
  );
}
