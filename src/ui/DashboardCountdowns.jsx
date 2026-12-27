import useLoader from "../hooks/useLoader";
import useNow from "../hooks/useNow";
import { loadEvents } from "../lib/api";
import { sceneClass, typeColor, typeIcon } from "../lib/eventTypes";
import { countdownProgress, currentTime, eventDay, eventStart, eventStatus, timeLeft } from "../lib/events";

import Icon from "./Icon";
import Markdown from "./Markdown";
import "../styles/event-types.css";

const pad = (n) => String(n).padStart(2, "0");
// Each digit in a fixed-width slot: the app font (Poppins) has no tabular
// figures, so without this the chip changes width every second and the
// strip jiggles.
const Digits = ({ value }) => [...String(value)].map((d, i) => <span key={i} className="digit">{d}</span>);
// "5d 04h 37m 31s" (days only when there are any).
function WithSeconds({ days, hours, minutes, seconds }) {
  return (
    <>
      {days ? <><Digits value={days} />d </> : null}
      <Digits value={pad(hours)} />h <Digits value={pad(minutes)} />m <Digits value={pad(seconds)} />s
    </>
  );
}

// The dashboard's countdowns as one compact strip (tasks get the space):
// a chip per running countdown, soonest event first, with the time left
// (to the second) and a thin progress line. Its own component so the per-second tick only
// re-renders the strip. Nothing shows while there are no countdowns.
export default function DashboardCountdowns() {
  const events = useLoader(loadEvents, "events");
  const now = useNow(1000);

  const running = (events.data ?? [])
    .map((e) => currentTime(e, now))
    .filter((e) => ["countdown", "ongoing"].includes(eventStatus(e, now)))
    .sort((a, b) => eventStart(a) - eventStart(b));

  if (running.length === 0) return null;

  return (
    <section className="countdown-strip" aria-label="Countdowns">
      <a className="strip-label" href="#/events" aria-label="Events" title="Events">
        <Icon name="hourglass" size={15} /><span className="strip-label-text">Events</span>
      </a>
      <ul>
        {running.map((e) => {
          const left = timeLeft(eventStart(e), now);
          const on = left.done ? eventDay(e, now) : null;
          return (
            <li key={e.id}>
              <a className={`strip-chip ${sceneClass(e.type)}`} style={e.type && { "--et": typeColor(e.type) }} href={`#/events/${e.id}`}>
                <span className="strip-name">
                  {e.type && <Icon name={typeIcon(e.type)} size={14} className="strip-type" />}<Markdown text={e.name} inline noLinks />
                </span>
                <span className="strip-left">{left.done ? (on ? `Day ${on.day} of ${on.of}` : "Today") : <WithSeconds {...left} />}</span>
                <span className="strip-bar" aria-hidden="true"><span style={{ width: `${countdownProgress(e, now)}%` }} /></span>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
