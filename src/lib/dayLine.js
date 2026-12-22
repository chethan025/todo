import { taskItem } from "./calendar";
import { formatTime, minutes } from "./date";
import { plainText } from "./text";

// What has a time today: routines, and tasks at their hours. Each gets a row
// where nothing else is at that time. missed: over and not ticked (a task
// that goes on tomorrow isn't).
export function dayBlocks(routines, tasks, today) {
  const rows = []; // when each row is free
  return [
    ...routines.filter((r) => r["start-time"]).map((r) => {
      const start = minutes(r["start-time"]);
      const end = minutes(r["end-time"]);
      return {
        id: `r${r.id}`, title: r.title, at: formatTime(r["start-time"]), done: r.completed, ends: true,
        start, end: end != null && end > start ? end : start + 30,
      };
    }),
    ...tasks.map(taskItem).filter((t) => t.start !== null)
      .map((t) => ({ id: t.key, title: plainText(t.title), at: t.time, done: t.done, ends: t.last <= today, start: t.start, end: t.end })),
  ]
    .sort((a, b) => a.start - b.start || b.end - a.end)
    .map((b) => {
      let row = rows.findIndex((free) => free <= b.start);
      if (row < 0) row = rows.length;
      rows[row] = b.end;
      return { ...b, row };
    });
}

// Is there anything to put on it?
export const hasDayLine = (routines, tasks) => routines.some((r) => r["start-time"]) || tasks.some((t) => t.task_time || t.task_end_time);
