import DashboardCountdowns from "../DashboardCountdowns";
import { FocusHead } from "../DashboardHello";
import DashboardUpcomingEvents from "../DashboardUpcomingEvents";
import LoadFailed from "../LoadFailed";
import Skeleton from "../Skeleton";
import TaskItem from "../TaskItem";
import BrimDay from "./BrimDay";
import BrimGrid from "./BrimGrid";
import Level from "./Level";

// Brim's Today (pages/Dashboard): a flat level behind the page stands as high
// as what's left of today and drains as things get done; the day is lines of
// type (bigger for more time planned), and the rest is plain columns under it.
// Its grids (BrimGrid) put the same parts in tiles, the level in one.
export default function BrimToday({
  look, userId, today, subtitle, loading, failed, day, tasks, routines, addTask, starred, comingUp, reminders,
  row, onTick, onRoutine, onStatus, onOpen,
}) {
  // Finished things leave the day for a small list below it.
  const finished = [
    ...[...day.late, ...tasks].filter((t) => t.completed).map(row),
    ...routines.filter((t) => t.completed).map((t) => (
      <TaskItem key={`routine-${t.id}`} title={t.title} done onToggle={(d) => onRoutine(t, d)} />
    )),
  ];
  const level = !loading && !failed && <Level left={day.left} total={day.total} />;
  const head = <FocusHead userId={userId} subtitle={subtitle} />;
  const work = (
    <section className="brim-today" aria-label="Today">
      {loading ? <Skeleton rows={3} /> : (
        <>
          {failed && <LoadFailed loader={failed} />}
          {day.left > 0 ? (
            <BrimDay late={day.late} tasks={tasks} routines={routines} today={today} onToggleTask={onTick}
              onToggleRoutine={onRoutine} onStatus={onStatus} onOpen={onOpen} />
          ) : !failed && (
            <p className="brim-clear">{finished.length > 0 ? "All clear. The rest of today is yours." : "Nothing planned for today."}</p>
          )}
        </>
      )}
      {addTask}
      {finished.length > 0 && (
        <div className="group">
          <h2 className="group-title">Done today <span className="count">{finished.length}</span></h2>
          <ul className="list brim-done">{finished}</ul>
        </div>
      )}
    </section>
  );

  if (look !== "brim") {
    return (
      <BrimGrid layout={look.slice(5)} starred={starred} parts={{
        glass: <>{level}{head}</>,
        today: work, soon: comingUp, reminders,
        countdowns: <DashboardCountdowns />, events: <DashboardUpcomingEvents />,
      }} />
    );
  }
  return (
    <div className="brim">
      {level}
      {head}
      {work}
      <DashboardCountdowns />
      <div className="brim-rest">
        {comingUp}
        {reminders}
        <DashboardUpcomingEvents />
      </div>
      {starred}
    </div>
  );
}
