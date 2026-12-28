// Planner and Stone: the day's figures in a row ("2/4 routines"), each
// linking to its page.
export default function Tally({ figures }) {
  return (
    <nav className="tally" aria-label="Totals">
      <Figure href="#/scheduled" {...figures.all} label="done in all" />
      <Figure href="#/daily" {...figures.routines} label="routines" />
      <Figure href="#/reminders" {...figures.reminders} label={figures.reminders.value === 1 ? "reminder" : "reminders"} />
      <Figure href="#/scheduled" {...figures.week} label="in the next 7 days" />
    </nav>
  );
}

function Figure({ href, value, max, label }) {
  return (
    <a className="tally-item" href={href}>
      <strong>{value}{max != null && <small>/{max}</small>}</strong> {label}
    </a>
  );
}
