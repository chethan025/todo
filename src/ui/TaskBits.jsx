import useNow from "../hooks/useNow";
import { dueMoment, dueText, localDate, shortDate, taskDateText } from "../lib/date";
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
// The time stays out of it (it's in the tooltip) until the last hour, when
// the badge counts down: "Due in 45 min". That's also the only badge a task
// without a due date gets.
export function DueBadge({ task, today = localDate() }) {
  const at = task.completed ? null : dueMoment(task);
  const now = useNow(15000, at !== null);
  if (task.completed) return null;
  const left = at === null ? 0 : Math.ceil((at - now) / 60000);
  const soon = left > 0 && left <= 60;
  if (!task.due_date && !soon) return null;
  const state = task.due_date && task.due_date < today ? "overdue" : soon || task.due_date === today ? "today" : "";
  const text = soon ? `${task.due_date || task.task_end_time ? "Due in" : "In"} ${left} min` : dueText(task.due_date, today);
  const full = taskDateText(task, today);
  return (
    <span className={`due ${state}`} title={state === "overdue" ? `Overdue: ${full}` : full}>
      <span className="due-long">{text}</span>
      <span className="due-short">{soon ? `${left} min` : shortDate(task.due_date, today)}</span>
    </span>
  );
}
