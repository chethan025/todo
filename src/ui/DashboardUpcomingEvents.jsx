import useLoader from "../hooks/useLoader";
import useNow from "../hooks/useNow";
import { loadEvents } from "../lib/api";
import { currentTime, daysFromToday, eventStart, eventStatus, eventWhen } from "../lib/events";
import { typeColor, typeIcon } from "../lib/eventTypes";
import { localDate } from "../lib/date";
import Empty from "./Empty";
import Icon from "./Icon";
import Markdown from "./Markdown";
import LoadFailed from "./LoadFailed";
import Skeleton from "./Skeleton";
import "../styles/event-types.css";

const SHOWN = 5;

// Events whose countdown hasn't started yet, soonest event first (as on the
// Events page; running countdowns are in the cards at the top).
export default function DashboardUpcomingEvents() {
  const events = useLoader(loadEvents, "events");
  const now = useNow(60000);
  const today = localDate(now);
  const upcoming = (events.data ?? []).map((e) => currentTime(e, now))
    .filter((e) => eventStatus(e, now) === "upcoming").sort((a, b) => eventStart(a) - eventStart(b));

  return (
    <section className="card panel">
      <div className="panel-head">
        <h2>Upcoming events{upcoming.length > 0 && <span className="count">{upcoming.length}</span>}</h2>
        <a className="link" href="#/events">View all <Icon name="arrow" size={14} /></a>
      </div>
      {events.loading ? <Skeleton rows={2} /> : events.failed ? <LoadFailed loader={events} /> : upcoming.length === 0 ? (
        <Empty icon="hourglass">No upcoming events. <a className="link" href="#/events">Add one</a></Empty>
      ) : (
        <ul className="list">
          {upcoming.slice(0, SHOWN).map((e) => (
            <li key={e.id} className={`task event-row ${e.type ? "has-type" : ""}`} style={e.type && { "--et": typeColor(e.type) }}>
              <a className="task-row" href={`#/events/${e.id}`}>
                <span className="event-icon"><Icon name={e.type ? typeIcon(e.type) : "hourglass"} size={16} /></span>
                <span className="task-main">
                  <span className="task-title"><Markdown text={e.name} inline noLinks /></span>
                  <span className="task-meta">
                    {eventWhen(e)} · countdown starts {daysFromToday(localDate(new Date(e.countdown_from)), today)}
                  </span>
                </span>
                <span className="pill">{daysFromToday(e.event_date, today)}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
      {upcoming.length > SHOWN && <a className="link more" href="#/events">+{upcoming.length - SHOWN} more</a>}
    </section>
  );
}
