import { dueText, formatTime, hoursText, isOneDay, localDate, shortDate, withHours, withTime } from "../lib/date";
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
// it's shorter ("Yesterday", "In 2 days", "Dec 24"; see the theme stylesheets).
// The time follows the day: the due time, or a one-day task's hours ("Due
// today, 10:00 – 12:00"; only the start when narrow). A one-day task without
// a due date only gets a badge for its hours: "10:00 – 12:00" today,
// "Dec 24, 10:00 – 12:00" otherwise.
export function DueBadge({ task, today = localDate() }) {
  if (task.completed) return null;
  const first = task.task_time ?? task.task_end_time;
  if (!task.due_date) {
    if (!task.date || !first) return null;
    const now = task.date === today;
    const day = shortDate(task.date, today);
    return (
      <span className="due" title={withHours(day, task)}>
        <span className="due-long">{now ? hoursText(task) : withHours(day, task)}</span>
        <span className="due-short">{now ? formatTime(first) : withTime(day, first)}</span>
      </span>
    );
  }
  const state = task.due_date < today ? "overdue" : task.due_date === today ? "today" : "";
  const oneDay = isOneDay(task);
  const due = dueText(task.due_date, today);
  const text = oneDay ? withHours(due, task) : withTime(due, task.task_end_time);
  return (
    <span className={`due ${state}`} title={state === "overdue" ? `Overdue: ${text}` : text}>
      <span className="due-long">{text}</span>
      <span className="due-short">{withTime(shortDate(task.due_date, today), oneDay ? first : task.task_end_time)}</span>
    </span>
  );
}
