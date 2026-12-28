import { hasDayLine } from "../../lib/dayLine";
import DashboardCountdowns from "../DashboardCountdowns";
import { FocusHead } from "../DashboardHello";
import DashboardUpcomingEvents from "../DashboardUpcomingEvents";
import { DayLine } from "../FocusToday";
import Panel from "../Panel";
import TaskStats from "../TaskStats";
import Widget from "../Widget";

// Glass's Today (pages/Dashboard): the date, then a row of glass cards (task
// figures, the day line of what has a time, countdowns), then a board of
// cards: today's tasks with routines beside them; coming up, reminders and
// events in a row; starred projects.
export default function GlassToday({
  userId, subtitle, day, ready, totals, tasks, routines, tasksCount, list, routinesPanel, starred, comingUp, reminders,
}) {
  return (
    <div className="glass-today">
      <FocusHead userId={userId} subtitle={subtitle} />
      <div className="glass-widgets">
        <Widget className="stats-widget">
          <TaskStats totals={totals} overdue={ready.overdue ? day.lateLeft : null} />
        </Widget>
        <Widget className="day-widget" role="region" aria-labelledby="day-widget-title">
          <h2 className="widget-title" id="day-widget-title">Your day</h2>
          <DayLine routines={routines} tasks={tasks} />
          {ready.day && !hasDayLine(routines, tasks) && (
            <p className="day-empty">
              Tasks and routines with a time show up here.{" "}
              <a className="link" href="#/scheduled">Add one</a>
            </p>
          )}
        </Widget>
        <Widget className="countdown-widget"><DashboardCountdowns /></Widget>
      </div>
      <div className="glass-board">
        <Panel title="Today" href="#/scheduled" className="board-today" count={tasksCount}>{list}</Panel>
        {routinesPanel()}
        {comingUp}
        {reminders}
        <DashboardUpcomingEvents />
        {starred}
      </div>
    </div>
  );
}
