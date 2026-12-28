// A todo's workflow status. null/"" = none. Each has its own colour
// (.st-<value> in the theme stylesheets) and icon (ui/Icon.jsx).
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

// Completed (for tasks that aren't dev features) and Launched (for dev
// features) both mean the work is finished, but only Launched ticks the
// task by itself. Completed leaves the tick box as it is: picking it
// never ticks an open task or unticks a ticked one.
const TICK_STATUS = "launched";
const FINISHED = ["completed", "launched"];

// The fields that change when a task is ticked (done) or unticked. A task
// with a status moves to Launched when ticked (Completed stays Completed),
// and loses Launched when unticked (Completed stays). A task without a
// status keeps none.
export function doneFields(task, done) {
  const fields = { completed: done };
  if (done && task.status && !FINISHED.includes(task.status)) fields.status = TICK_STATUS;
  if (!done && task.status === TICK_STATUS) fields.status = null;
  return fields;
}

// The fields that change when a task's status is picked: Launched ticks
// it; Completed leaves the tick as it is; any other status unticks a
// ticked task that was Completed or Launched.
export function statusFields(task, status) {
  const fields = { status: status || null };
  if (status === TICK_STATUS) fields.completed = true;
  else if (status !== "completed" && task.completed && FINISHED.includes(task.status)) fields.completed = false;
  return fields;
}

// A task ticked or unticked, or with another status, as it will be once
// saved (the database sets the real completed_at).
export const withDone = (t, done) => ({
  ...t,
  ...doneFields(t, done),
  completed_at: done ? t.completed_at ?? new Date().toISOString() : null,
});
export const withStatus = (t, status) => {
  const next = { ...t, ...statusFields(t, status) };
  return next.completed === t.completed ? next : withDone(next, next.completed);
};
