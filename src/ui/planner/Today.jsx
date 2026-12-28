import DashboardCountdowns from "../DashboardCountdowns";
import { DayPage } from "../DashboardHello";
import DashboardUpcomingEvents from "../DashboardUpcomingEvents";
import Icon from "../Icon";
import Tally from "../Tally";

// Planner's Today (pages/Dashboard): two columns. Today as a planner day page
// with starred projects below it; countdowns, coming up, reminders and events
// in a rail beside.
export default function PlannerToday({ userId, subtitle, figures, list, starred, comingUp, reminders }) {
  return (
    <div className="today-layout">
      <div className="today-main">
        <DayPage userId={userId} subtitle={subtitle}
          tally={<Tally figures={figures} />}
          aside={<a className="link day-link" href="#/scheduled">Scheduled <Icon name="arrow" size={14} /></a>}>
          {list}
        </DayPage>
        {starred}
      </div>
      <aside className="today-rail" aria-label="Ahead">
        <DashboardCountdowns />
        {comingUp}
        {reminders}
        <DashboardUpcomingEvents />
      </aside>
    </div>
  );
}
