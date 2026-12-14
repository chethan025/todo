import useLoader from "../hooks/useLoader";
import useNow from "../hooks/useNow";
import { loadEvents } from "../lib/api";
import { countdownProgress, eventStart, eventStatus, eventWhen } from "../lib/events";
import Countdown from "./Countdown";
import Icon from "./Icon";
import Markdown from "./Markdown";

// The dashboard's countdown card: the running countdown whose event comes
// soonest. Its own component so the per-second tick only re-renders this card.
export default function DashboardCountdown() {
  const events = useLoader(loadEvents, "events");
  const now = useNow(1000);

  const ongoing = (events.data ?? [])
    .filter((e) => eventStatus(e, now) === "ongoing")
    .sort((a, b) => eventStart(a) - eventStart(b));
  const next = ongoing[0];

  return (
    <a className="stat stat-countdown" href={next ? `#/events/${next.id}` : "#/events"}>
      <span className="stat-label">
        <Icon name="hourglass" size={16} />Countdown
        {ongoing.length > 1 && <span className="stat-more">+{ongoing.length - 1} more</span>}
      </span>
      {events.loading ? <span className="stat-value">–</span> : next ? (
        <>
          <span className="countdown-card-head">
            <span className="countdown-card-name"><Markdown text={next.name} inline noLinks /></span>
            <span className="stat-sub">{eventWhen(next)}</span>
          </span>
          <Countdown event={next} now={now} compact />
          <div className="progress" aria-hidden="true"><span style={{ width: `${countdownProgress(next, now)}%` }} /></div>
        </>
      ) : (
        <>
          <span className="stat-value">0</span>
          <span className="stat-sub">No countdowns running. Add an event to start one.</span>
        </>
      )}
    </a>
  );
}
