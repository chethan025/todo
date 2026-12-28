import DashboardCountdowns from "../DashboardCountdowns";
import { FocusHead } from "../DashboardHello";
import DashboardUpcomingEvents from "../DashboardUpcomingEvents";
import Panel from "../Panel";
import { DayDial, RoutinePads, WeekAhead } from "./TodayParts";

// Relief's Today (pages/Dashboard): the day's dial beside the date and
// countdowns, today's tasks and events beside push-pads for routines and
// reminders, a key per day for the week ahead, then starred projects.
export default function ReliefToday({
  userId, today, subtitle, loading, day, routines, tasksCount, week, weekList, list, routinesPanel, starred, reminders, row, onRoutine,
}) {
  return (
    <div className="desk">
      <div className="desk-top">
        <DayDial done={day.done} total={day.total} loading={loading} />
        <FocusHead userId={userId} subtitle={subtitle} />
        <DashboardCountdowns />
      </div>
      <div className="desk-column">
        <Panel title="Today" href="#/scheduled" count={tasksCount}>{list}</Panel>
        <DashboardUpcomingEvents />
      </div>
      <div className="desk-column">
        {routinesPanel({ rows: 2, children: <RoutinePads routines={routines} onToggle={onRoutine} /> })}
        {reminders}
      </div>
      <Panel title="Next 7 days" href="#/scheduled" className="desk-week">
        {weekList(<WeekAhead tasks={week} today={today} row={row} />)}
      </Panel>
      {starred}
    </div>
  );
}
