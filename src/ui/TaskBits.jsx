import { dueText, formatTime, localDate, shortDate, withTime } from "../lib/date";
import { projectColor } from "../lib/projectStyle";

// "#Project" tag linking to the project, in the project's colour.
export function ProjectTag({ project }) {
  if (!project) return null;
  return (
    <a className="tag project-tag" href={`#/projects/${project.id}`} onClick={(e) => e.stopPropagation()}
      style={{ "--pc": projectColor(project) }}>
      <span className="project-dot" aria-hidden="true" />{project.name}
    </a>
  );
}

// "Due today", "Due tomorrow", "Due Dec 24": red when overdue, highlighted
// when due today. Nothing for a finished task. In a very narrow task row
// the "Due" is dropped ("Yesterday", "In 2 days", "Dec 24"; see the theme stylesheets).
// A time follows the day ("Due today, 14:00"). A one-day task without a due
// date only gets a badge for its time: "14:00" today, "Dec 24, 14:00" else.
export function DueBadge({ task, today = localDate() }) {
  if (task.completed) return null;
  if (!task.due_date) {
    if (!task.date || !task.task_time) return null;
    return <span className="due">{task.date === today ? formatTime(task.task_time) : withTime(shortDate(task.date, today), task.task_time)}</span>;
  }
  const state = task.due_date < today ? "overdue" : task.due_date === today ? "today" : "";
  const text = withTime(dueText(task.due_date, today), task.task_time);
  return (
    <span className={`due ${state}`} title={state === "overdue" ? `Overdue: ${text}` : text}>
      <span className="due-long">{text}</span>
      <span className="due-short">{withTime(shortDate(task.due_date, today), task.task_time)}</span>
    </span>
  );
}
