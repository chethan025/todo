// What a day holds and how much of it is done: the one count behind every
// look's progress, the "things left" line and the levels.
//
// - tasks: the tasks on that day. overdue: late ones from before it.
//   finished: others ticked off on that day. routines: that day's.
// - A task counts once, however many of the lists it's in.
export function daySummary({ routines = [], tasks = [], overdue = [], finished = [] }) {
  const inTasks = new Set(tasks.map((t) => t.id));
  const alsoFinished = finished.filter((t) => t.completed && !inTasks.has(t.id));
  const isFinished = new Set(alsoFinished.map((t) => t.id));
  const late = overdue.filter((t) => !inTasks.has(t.id) && !isFinished.has(t.id));

  const open = tasks.filter((t) => !t.completed);
  const lateLeft = late.filter((t) => !t.completed).length;
  const doneTasks = [...tasks.filter((t) => t.completed), ...alsoFinished];
  const routinesDone = routines.filter((r) => r.completed).length;

  const left = open.length + lateLeft + routines.length - routinesDone;
  const done = doneTasks.length + late.length - lateLeft + routinesDone;
  return {
    late, // overdue and not one of the day's own
    lateLeft,
    open, // the day's own tasks, still to do
    doneTasks, // the day's own, then the others finished on it
    tasksDone: tasks.length - open.length,
    routinesDone,
    left,
    done,
    total: left + done,
  };
}
