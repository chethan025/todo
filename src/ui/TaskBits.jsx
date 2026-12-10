import { formatDate, localDate } from "../lib/date";

// "#Project" tag linking to the project. Doesn't expand the row it's in.
export function ProjectTag({ project }) {
  if (!project) return null;
  return (
    <a className="tag" href={`#/projects/${project.id}`} onClick={(e) => e.stopPropagation()}>
      #{project.name}
    </a>
  );
}

// "Due Fri, 12 Dec" — red when overdue, highlighted when due today.
export function DueBadge({ task }) {
  if (!task.due_date) return null;
  const today = localDate();
  const state = task.completed ? "" : task.due_date < today ? "overdue" : task.due_date === today ? "today" : "";
  const text = task.due_date === today ? "Due today" : `Due ${formatDate(task.due_date, { weekday: false })}`;
  return <span className={`due ${state}`}>{text}</span>;
}
