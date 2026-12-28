// Ticking, adding, editing and deleting: saves the change (lib/api.js) and
// brings everything on screen that shows it up to date (lib/live.js), so no
// page has to know which other lists a change touches.
// - A tick or a status shows at once in every list that has the task, and is
//   put back if saving fails.
// - Anything that can move a task between lists loads those lists again.
// Each returns true once saved (addNewProject: the project), false (null) if not.
import {
  addDaily, addProject, addScheduled, addTodo, deleteDaily, deleteProject, deleteScheduled, deleteTodo,
  patchTask, setDailyDone, setScheduledDone, setTaskStatus, setTodoDone, updateDaily, updateProject, updateTodo,
} from "./api";
import { patch, reload } from "./live.js";
import { withDone, withStatus } from "./status.js";
import { isOverdue } from "./taskDates.js";
import { localDate } from "./date.js";

// The keys (hooks/useLoader.js) that hold tasks: flat lists, and the starred
// projects, each with its tasks.
const TASK_LISTS = /^(scheduled|overdue|upcoming|completed-on|calendar|project-tasks):|^undated$/;
const STARRED = "starred";
// What counts or lists finished things.
const FINISHED = /^(completed-on|completed-since):|^totals$/;

const inList = (id, update) => (list) => list.map((x) => (x.id === id ? update(x) : x));
const inProjects = (id, update) => (projects) => projects.map((p) => (
  p.tasks.some((t) => t.id === id) ? { ...p, tasks: inList(id, update)(p.tasks) } : p));

// Shows `update` of a row while `save` runs, and `undo` of it if that fails.
async function shownAtOnce(places, update, undo, save) {
  const saved = places.map(([keys, wrap]) => patch(keys, wrap(update), { saving: true }));
  const ok = await save();
  saved.forEach((done) => done(ok));
  if (!ok) places.forEach(([keys, wrap]) => { patch(keys, wrap(undo)); reload(keys); });
  return ok;
}

async function changeTask(task, update, save) {
  const next = update(task);
  const undo = (t) => ({ ...t, status: task.status, completed: task.completed, completed_at: task.completed_at });
  const ok = await shownAtOnce([
    [TASK_LISTS, (fn) => inList(task.id, fn)],
    [STARRED, (fn) => inProjects(task.id, fn)],
  ], update, undo, save);
  if (ok && next.completed !== task.completed) {
    reload(FINISHED, "projects");
    // Late again: the overdue list only has it if it was ticked there.
    if (isOverdue(next, localDate())) reload(/^overdue:/);
  }
  return ok;
}

export const tickTask = (task, done) => changeTask(task, (t) => withDone(t, done), () => setScheduledDone(task, done));
export const pickStatus = (task, status) => changeTask(task, (t) => withStatus(t, status), () => setTaskStatus(task, status));

// Loads again whatever is on screen of these. For a change that may move,
// add or remove tasks, projects or reminders.
export const tasksChanged = () => reload(TASK_LISTS, STARRED, FINISHED, "projects");
export const projectsChanged = () => reload(TASK_LISTS, STARRED, FINISHED, "projects", /^notes:/);
const todosChanged = () => reload("todos", FINISHED);
const routinesChanged = () => reload(/^daily:/);

const then = (changed) => (save) => async (...args) => {
  const ok = await save(...args);
  if (ok) changed();
  return ok;
};
const [onTasks, onProjects, onTodos, onRoutines] = [tasksChanged, projectsChanged, todosChanged, routinesChanged].map(then);

export const addTask = onTasks(addScheduled);
export const editTask = onTasks(patchTask);
export const removeTask = onTasks(deleteScheduled);

export const addNewProject = onProjects(addProject);
export const editProject = onProjects(updateProject);
export const removeProject = onProjects(deleteProject);

export const addReminder = onTodos(addTodo);
export const editReminder = onTodos(updateTodo);
export const removeReminder = onTodos(deleteTodo);
export const tickReminder = async (todo, done) => {
  const ok = await shownAtOnce([["todos", (fn) => inList(todo.id, fn)]], (t) => withDone(t, done),
    (t) => ({ ...t, completed: todo.completed, completed_at: todo.completed_at }), () => setTodoDone(todo, done));
  if (ok) reload(FINISHED);
  return ok;
};

export const addRoutine = onRoutines(addDaily);
export const editRoutine = onRoutines(updateDaily);
export const removeRoutine = onRoutines(deleteDaily);
export const tickRoutine = (routine, done, today) => shownAtOnce([[`daily:${today}`, (fn) => inList(routine.id, fn)]],
  (r) => ({ ...r, completed: done }), (r) => ({ ...r, completed: routine.completed }), () => setDailyDone(routine.id, done, today));
