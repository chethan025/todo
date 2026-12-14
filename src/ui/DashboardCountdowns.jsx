import useLoader from "../hooks/useLoader";
import useNow from "../hooks/useNow";
import { loadEvents } from "../lib/api";
import { countdownProgress, eventStatus, eventWhen } from "../lib/events";
import Countdown from "./Countdown";
import Icon from "./Icon";
import Markdown from "./Markdown";
import Skeleton from "./Skeleton";

// Running countdowns on the dashboard, soonest first. Its own component so
// the per-second tick only re-renders this section.
// Shows nothing if events can't be loaded (e.g. the table doesn't exist yet).
export default function DashboardCountdowns() {
  const events = useLoader(loadEvents, "events");
  const now = useNow(1000);
  if (!events.loading && events.data === null) return null;

  const ongoing = (events.data ?? []).filter((e) => eventStatus(e, now) === "ongoing");
  const nextUp = (events.data ?? []).filter((e) => eventStatus(e, now) === "upcoming").length;

  return (
    <section className="dash-countdowns">
      <div className="panel-head">
        <h2><Icon name="hourglass" size={18} /> Countdowns{ongoing.length > 0 && <span className="count">{ongoing.length}</span>}</h2>
        <a className="link" href="#/events">All events <Icon name="arrow" size={14} /></a>
      </div>
      {events.loading ? <Skeleton rows={1} /> : (
        <div className="countdown-cards">
          {ongoing.map((e) => (
            <a key={e.id} className="card countdown-card" href={`#/events/${e.id}`}>
              <span className="countdown-card-name"><Markdown text={e.name} inline noLinks /></span>
              <span className="muted small">{eventWhen(e)}</span>
              <Countdown event={e} now={now} compact />
              <div className="progress" aria-hidden="true"><span style={{ width: `${countdownProgress(e, now)}%` }} /></div>
            </a>
          ))}
          {ongoing.length === 0 && (
            <a className="card countdown-card add-countdown" href="#/events">
              <Icon name="hourglass" size={22} />
              <strong>No countdowns running</strong>
              <span className="muted small">{nextUp ? `${nextUp} upcoming event${nextUp === 1 ? "" : "s"} waiting to start.` : "Add an event to start one."}</span>
            </a>
          )}
        </div>
      )}
    </section>
  );
}
