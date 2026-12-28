import DashboardCountdowns from "../DashboardCountdowns";
import { FocusHead } from "../DashboardHello";
import DashboardUpcomingEvents from "../DashboardUpcomingEvents";
import Panel from "../Panel";
import DayBalls from "./DayBalls";

// Clay's Today (pages/Dashboard): the date over a tray with a ball per thing
// to do, then a block of clay per part of the day in its page's colour:
// today's tasks and what's coming up beside routines, reminders and events,
// then starred projects.
export default function ClayToday({
  userId, subtitle, loading, day, tasks, routines, tasksCount, list, routinesPanel, starred, comingUp, reminders,
}) {
  return (
    <div className="table-top">
      <div className="table-head">
        <FocusHead userId={userId} subtitle={subtitle} />
        <DashboardCountdowns />
      </div>
      <DayBalls day={day} tasks={tasks} routines={routines} loading={loading} />
      <div className="table-columns">
        <div className="table-column">
          <Panel title="Today" href="#/scheduled" className="clay-dashboard" count={tasksCount}>{list}</Panel>
          <div className="clay-scheduled">{comingUp}</div>
        </div>
        <div className="table-column">
          {routinesPanel({ className: "clay-daily" })}
          <div className="clay-reminders">{reminders}</div>
          <div className="clay-events"><DashboardUpcomingEvents /></div>
        </div>
      </div>
      <div className="clay-projects">{starred}</div>
    </div>
  );
}
