import { eventStart, timeLeft } from "../lib/events";

const pad = (n) => String(n).padStart(2, "0");

// A live countdown to an event: days, hours, minutes, seconds.
// On the day of an all-day event (or once its time is reached) it says so.
// compact: smaller digits, for the dashboard.
export default function Countdown({ event, now, compact = false }) {
  const left = timeLeft(eventStart(event), now);
  if (left.done) {
    return <div className={`countdown is-now ${compact ? "compact" : ""}`}><span className="countdown-now">It's today!</span></div>;
  }
  const parts = [
    { label: left.days === 1 ? "day" : "days", value: left.days },
    { label: "hrs", value: pad(left.hours) },
    { label: "min", value: pad(left.minutes) },
    { label: "sec", value: pad(left.seconds) },
  ];
  const spoken = `${left.days} days, ${left.hours} hours, ${left.minutes} minutes left`;
  return (
    <div className={`countdown ${compact ? "compact" : ""}`} role="timer" aria-label={spoken}>
      {parts.map((p) => (
        <span key={p.label} className="countdown-part" aria-hidden="true">
          <span className="countdown-value">{p.value}</span>
          <span className="countdown-label">{p.label}</span>
        </span>
      ))}
    </div>
  );
}
