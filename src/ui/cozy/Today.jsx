import CozyWindow from "../CozyWindow";
import DashboardCountdowns from "../DashboardCountdowns";
import { CalmHello } from "../DashboardHello";
import DashboardUpcomingEvents from "../DashboardUpcomingEvents";

// Cozy's Today (pages/Dashboard): the greeting with the day's progress beside
// the kind's scene, then today's tasks and starred projects beside what's
// ahead.
export default function CozyToday({ look, userId, subtitle, day, list, starred, comingUp, reminders }) {
  return (
    <div className="cozy-today">
      <div className="cozy-hearth">
        <CalmHello userId={userId} subtitle={subtitle} done={day.done} total={day.total} />
        <CozyWindow look={look} />
      </div>
      <DashboardCountdowns />
      <div className="cozy-room">
        <div className="cozy-work">
          <section className="card cozy-main" aria-label="Today">{list}</section>
          {starred}
        </div>
        <aside className="cozy-side" aria-label="Ahead">
          {comingUp}
          {reminders}
          <DashboardUpcomingEvents />
        </aside>
      </div>
    </div>
  );
}
