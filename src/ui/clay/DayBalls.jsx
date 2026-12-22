// The Clay look's progress for Today (pages/Dashboard): a tray with a ball
// of clay for everything on the day. Overdue tasks, today's tasks and
// routines each have their own colour; a finished one is squashed flat.
export default function DayBalls({ late, tasks, routines, loading }) {
  const balls = [
    ...late.map((t) => ({ ...t, kind: "late" })),
    ...tasks.map((t) => ({ ...t, kind: "task" })),
    ...routines.map((t) => ({ ...t, kind: "routine" })),
  ].sort((a, b) => Number(b.completed) - Number(a.completed));
  if (loading || balls.length === 0) return null;
  const done = balls.filter((b) => b.completed).length;
  return (
    <div className="day-balls">
      <p className="day-balls-count"><strong>{done}</strong> of {balls.length} done</p>
      <ul aria-hidden="true">
        {balls.map((b) => (
          <li key={`${b.kind}-${b.id}`} title={b.title} className={`ball ball-${b.kind} ${b.completed ? "flat" : ""}`} />
        ))}
      </ul>
    </div>
  );
}
