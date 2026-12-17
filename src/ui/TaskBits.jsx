import { dueText, localDate } from "../lib/date";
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
// when due today. Nothing for a finished task.
export function DueBadge({ task, today = localDate() }) {
  if (!task.due_date || task.completed) return null;
  const state = task.due_date < today ? "overdue" : task.due_date === today ? "today" : "";
  return (
    <span className={`due ${state}`} title={state === "overdue" ? "Overdue" : undefined}>
      {dueText(task.due_date, today)}
    </span>
  );
}
