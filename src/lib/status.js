// A todo's workflow status. null/"" = none. Each has its own colour
// (.st-<value> in app.css).
export const STATUSES = [
  { value: "planning", label: "Planning" },
  { value: "overview", label: "Overview" },
  { value: "discussion", label: "Discussion" },
  { value: "building", label: "Building" },
  { value: "testing", label: "Testing" },
  { value: "debug", label: "Debug" },
  { value: "review", label: "Review" },
  { value: "approved", label: "Approved" },
  { value: "ongoing", label: "Ongoing" },
  { value: "completed", label: "Completed" },
  { value: "launched", label: "Launched" },
];

export const statusLabel = (value) => STATUSES.find((s) => s.value === value)?.label ?? "";

// The status that means the work is finished: the tick box and Launched
// move together. Completed is just a workflow step and doesn't tick.
export const DONE_STATUS = "launched";
const isDoneStatus = (s) => s === DONE_STATUS;

// The fields that change when a task is ticked (done) or unticked. A task
// with a status moves to Launched when ticked, and loses Launched when
// unticked. A task without a status keeps none.
export function doneFields(task, done) {
  const fields = { completed: done };
  if (done && task.status && !isDoneStatus(task.status)) fields.status = DONE_STATUS;
  if (!done && isDoneStatus(task.status)) fields.status = null;
  return fields;
}

// The fields that change when a task's status is picked: Launched ticks
// it; moving off Launched unticks it.
export function statusFields(task, status) {
  const fields = { status: status || null };
  if (isDoneStatus(status)) fields.completed = true;
  else if (task.completed && isDoneStatus(task.status)) fields.completed = false;
  return fields;
}
