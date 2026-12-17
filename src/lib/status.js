// A todo's workflow status. null/"" = none. Each has its own colour
// (.st-<value> in app.css).
export const STATUSES = [
  { value: "overview", label: "Overview" },
  { value: "discussion", label: "Discussion" },
  { value: "build", label: "Build" },
  { value: "test", label: "Test" },
  { value: "debug", label: "Debug" },
  { value: "review", label: "Review" },
  { value: "approved", label: "Approved" },
  { value: "ongoing", label: "Ongoing" },
  { value: "completed", label: "Completed" },
  { value: "launched", label: "Launched" },
];

export const statusLabel = (value) => STATUSES.find((s) => s.value === value)?.label ?? "";

// Statuses that mean the work is finished: the tick box and these move
// together.
export const DONE_STATUSES = ["completed", "launched"];
const isDoneStatus = (s) => DONE_STATUSES.includes(s);

// The fields that change when a task is ticked (done) or unticked. A task
// with a status moves to Completed when ticked, and loses Completed /
// Launched when unticked. A task without a status keeps none.
export function doneFields(task, done) {
  const fields = { completed: done };
  if (done && task.status && !isDoneStatus(task.status)) fields.status = "completed";
  if (!done && isDoneStatus(task.status)) fields.status = null;
  return fields;
}

// The fields that change when a task's status is picked: Completed or
// Launched tick it; moving off them unticks it.
export function statusFields(task, status) {
  const fields = { status: status || null };
  if (isDoneStatus(status)) fields.completed = true;
  else if (task.completed && isDoneStatus(task.status)) fields.completed = false;
  return fields;
}
