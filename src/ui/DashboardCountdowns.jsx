import useLoader from "../hooks/useLoader";
import useNow from "../hooks/useNow";
import { loadEvents } from "../lib/api";
import { countdownProgress, eventStart, eventStatus, eventWhen } from "../lib/events";
import Countdown from "./Countdown";
import Icon from "./Icon";
import Markdown from "./Markdown";

const SLOTS = 2;

function CountdownCard({ event, now, more }) {
  return (
    <a className="stat stat-countdown" href={`#/events/${event.id}`}>
      <span className="stat-label">
        <Icon name="hourglass" size={16} />Countdown
        {more > 0 && <span className="stat-more">+{more} more</span>}
      </span>
      <span className="countdown-card-head">
        <span className="countdown-card-name"><Markdown text={event.name} inline noLinks /></span>
        <span className="stat-sub">{eventWhen(event)}</span>
      </span>
      <Countdown event={event} now={now} compact />
      <div className="progress" aria-hidden="true"><span style={{ width: `${countdownProgress(event, now)}%` }} /></div>
    </a>
  );
}

function AddEventCard({ wide, title, text }) {
  return (
    <a className={`stat stat-countdown add-countdown ${wide ? "wide" : ""}`} href="#/events">
      <Icon name="plus" size={22} />
      <strong>{title}</strong>
      <span className="stat-sub">{text}</span>
    </a>
  );
}

// The dashboard's countdown cards: the two running countdowns whose events
// come soonest. With only one, the second slot invites adding more events;
// with none, one wide card does. Its own component so the per-second tick
// only re-renders these cards.
export default function DashboardCountdowns() {
  const events = useLoader(loadEvents, "events");
  const now = useNow(1000);

  if (events.loading) {
    return Array.from({ length: SLOTS }, (_, i) => (
      <div key={i} className="stat stat-countdown" aria-hidden="true">
        <span className="stat-label"><Icon name="hourglass" size={16} />Countdown</span>
        <span className="stat-value">–</span>
      </div>
    ));
  }

  const ongoing = (events.data ?? [])
    .filter((e) => ["countdown", "ongoing"].includes(eventStatus(e, now)))
    .sort((a, b) => eventStart(a) - eventStart(b));

  if (ongoing.length === 0) {
    return <AddEventCard wide title="No countdowns running" text="Add an event to start one." />;
  }

  const shown = ongoing.slice(0, SLOTS);
  return (
    <>
      {shown.map((e, i) => (
        <CountdownCard key={e.id} event={e} now={now} more={i === shown.length - 1 ? ongoing.length - shown.length : 0} />
      ))}
      {shown.length < SLOTS && <AddEventCard title="Add more events" text="Count down to another day that matters." />}
    </>
  );
}
