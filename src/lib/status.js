// A todo's workflow status. null/"" = none. Each has its own colour
// (.st-<value> in app.css) and icon (ui/Icon.jsx).
export const STATUSES = [
  { value: "planning", label: "Planning", icon: "clipboard" },
  { value: "overview", label: "Overview", icon: "layers" },
  { value: "discussion", label: "Discussion", icon: "chat" },
  { value: "building", label: "Building", icon: "wrench" },
  { value: "testing", label: "Testing", icon: "flask" },
  { value: "debug", label: "Debug", icon: "bug" },
  { value: "review", label: "Review", icon: "search" },
  { value: "approved", label: "Approved", icon: "thumb" },
  { value: "ongoing", label: "Ongoing", icon: "play" },
  { value: "completed", label: "Completed", icon: "checkCircle" },
  { value: "launched", label: "Launched", icon: "rocket" },
];

export const statusLabel = (value) => STATUSES.find((s) => s.value === value)?.label ?? "";
export const statusIcon = (value) => STATUSES.find((s) => s.value === value)?.icon ?? "circle";

// Statuses that mean the work is finished, so the task is ticked:
// Completed (for tasks that aren't dev features) and Launched (for dev
// features). Ticking the box sets Launched.
export const DONE_STATUSES = ["completed", "launched"];
const TICK_STATUS = "launched";
const isDoneStatus = (s) => DONE_STATUSES.includes(s);

// The fields that change when a task is ticked (done) or unticked. A task
// with a status moves to Launched when ticked (Completed stays Completed),
// and loses Completed / Launched when unticked. A task without a status
// keeps none.
export function doneFields(task, done) {
  const fields = { completed: done };
  if (done && task.status && !isDoneStatus(task.status)) fields.status = TICK_STATUS;
  if (!done && isDoneStatus(task.status)) fields.status = null;
  return fields;
}

// The fields that change when a task's status is picked: Completed or
// Launched tick it (switching between them keeps it ticked); moving off
// them unticks it.
export function statusFields(task, status) {
  const fields = { status: status || null };
  if (isDoneStatus(status)) fields.completed = true;
  else if (task.completed && isDoneStatus(task.status)) fields.completed = false;
  return fields;
}
