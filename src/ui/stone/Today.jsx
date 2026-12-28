import DashboardCountdowns from "../DashboardCountdowns";
import { CalmHello } from "../DashboardHello";
import DashboardUpcomingEvents from "../DashboardUpcomingEvents";
import Tally from "../Tally";

// Stone's Today (pages/Dashboard): one calm column. The greeting with the
// day's progress, the countdowns, Today on one sheet, then "Later": coming up
// and reminders side by side, starred projects and events below.
export default function StoneToday({ userId, subtitle, day, figures, list, starred, comingUp, reminders }) {
  return (
    <div className="calm">
      <CalmHello userId={userId} subtitle={subtitle} done={day.done} total={day.total} tally={<Tally figures={figures} />} />
      <DashboardCountdowns />
      <section className="card calm-today" aria-label="Today">{list}</section>
      <div className="calm-later">
        {comingUp}
        {reminders}
        {starred}
        <DashboardUpcomingEvents />
      </div>
    </div>
  );
}
