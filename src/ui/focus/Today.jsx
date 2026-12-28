import { hasDayLine } from "../../lib/dayLine";
import DashboardCountdowns from "../DashboardCountdowns";
import { FocusHead } from "../DashboardHello";
import DashboardUpcomingEvents from "../DashboardUpcomingEvents";
import { DayLine, NextUp } from "../FocusToday";

// Focus's Today (pages/Dashboard): the day's work on the left (the date, the
// next task in the spotlight, the day line of what has a time, then the
// lists); countdowns, coming up, reminders, starred projects and events in a
// quiet column beside it.
export default function FocusToday({
  userId, today, subtitle, loading, failed, day, tasks, routines, list, starred, comingUp, reminders, onTick, onStatus, onOpen,
}) {
  return (
    <div className="focus-today">
      <div className="focus-work">
        <FocusHead userId={userId} subtitle={subtitle} />
        {!loading && !failed && (
          <NextUp task={day.late[0] ?? day.open[0] ?? null} today={today} onToggle={onTick} onStatus={onStatus} onOpen={onOpen} />
        )}
        {hasDayLine(routines, tasks) && <DayLine routines={routines} tasks={tasks} />}
        <section className="focus-lists" aria-label="Today">{list}</section>
      </div>
      <aside className="focus-side" aria-label="Ahead">
        <DashboardCountdowns />
        {comingUp}
        {starred}
        {reminders}
        <DashboardUpcomingEvents />
      </aside>
    </div>
  );
}
