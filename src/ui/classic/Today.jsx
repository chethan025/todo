import DashboardCountdowns from "../DashboardCountdowns";
import { ClassicHello } from "../DashboardHello";
import DashboardUpcomingEvents from "../DashboardUpcomingEvents";
import Icon from "../Icon";
import Progress from "../Progress";

// A small totals card.
function MiniStat({ href, icon, label, value, max }) {
  return (
    <a className="mini-stat" href={href}>
      <span className="mini-stat-label"><Icon name={icon} size={14} />{label}</span>
      <span className="mini-stat-value">{value}{max != null && <small>/{max}</small>}</span>
      {max != null && <Progress value={value} max={max} />}
    </a>
  );
}

// Classic's Today (pages/Dashboard): greeting, totals cards, countdown strip,
// Today, then the rest in pairs.
export default function ClassicToday({ userId, subtitle, figures, list, starred, comingUp, reminders }) {
  return (
    <>
      <ClassicHello userId={userId} subtitle={subtitle} />

      <section className="mini-stats" aria-label="Totals">
        <MiniStat href="#/scheduled" icon="check" label="All tasks done" {...figures.all} />
        <MiniStat href="#/daily" icon="daily" label="Routines today" {...figures.routines} />
        <MiniStat href="#/reminders" icon="bell" label="Open reminders" {...figures.reminders} />
        <MiniStat href="#/scheduled" icon="clock" label="Next 7 days" {...figures.week} />
      </section>

      <DashboardCountdowns />

      <section className="card today-hero" aria-labelledby="today-title">
        <div className="panel-head">
          <h2 id="today-title">Today</h2>
          <a className="link" href="#/scheduled">Scheduled <Icon name="arrow" size={14} /></a>
        </div>
        {list}
      </section>

      <div className="grid-2 dash-row">
        {starred}
        {comingUp}
      </div>

      <div className="grid-2 dash-row">
        {reminders}
        <DashboardUpcomingEvents />
      </div>
    </>
  );
}
