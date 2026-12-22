import { useLayoutEffect, useRef, useState } from "react";
import Icon from "../Icon";
import useNow from "../../hooks/useNow";
import { localDate } from "../../lib/date";
import { allDayBars, dayNumber, hourText, longDay, timedBlocks, weekdayText } from "../../lib/calendar";
import CalendarItem from "./CalendarItem";

const HOURS = Array.from({ length: 24 }, (_, h) => h);
// How many lines of a title fit in this many minutes, with its time (which
// may wrap) underneath, or without.
const titleLines = (room, tight) => Math.max(1, Math.floor((room / 60 * 56 - (tight ? 6 : 34)) / 18));
const TIGHT = 64; // minutes free above the blocks inside: less has no room for the time
const LANES = 3; // all-day lanes shown before "more"

// A week with the dates across the top and the hours down the side: an
// all-day row (what has no time), then the day's 24 hours, scrolled to
// a little before now. Clicking an hour still to come adds an
// event there.
// - strip: the dates on top; days: the columns below (on phones only the
//   picked one)
// - spotlight: the picked day's column is wider (Focus)
export default function WeekGrid({ strip, days, picked, spotlight, items, onPick, onOpen, onAddAt }) {
  const now = useNow(30000);
  const today = localDate(now);
  const minute = now.getHours() * 60 + now.getMinutes();
  const scroller = useRef(null);
  const [allLanes, setAllLanes] = useState(false);

  const bars = allDayBars(items, days);
  const lanes = Math.max(0, ...bars.map((b) => b.lane + 1));
  const shown = allLanes ? bars : bars.filter((b) => b.lane < LANES);
  const hidden = bars.length - bars.filter((b) => b.lane < LANES).length;
  const wide = spotlight && days.length > 1;
  const cols = days.map((d) => (wide && d === picked ? "minmax(0, 2.4fr)" : "minmax(0, 1fr)")).join(" ");

  // Once, when it first shows: an hour before now on a week with today,
  // otherwise 07:00.
  const startAt = strip.includes(today) ? Math.max(0, now.getHours() - 1) : 7;
  const first = useRef(startAt);
  useLayoutEffect(() => {
    const el = scroller.current;
    const hour = el.querySelector(".cv-hour");
    el.scrollTop = hour.offsetHeight * first.current - 10; // room for the hour's label
  }, []);

  const dayClass = (d) => `${d === today ? "is-today" : ""} ${d === picked ? "is-picked" : ""} ${d < today ? "is-gone" : ""}`;

  return (
    <div className={`cv-week ${days.length === 1 ? "one-day" : ""}`} style={{ "--cols": cols }}>
      <div className="cv-scroll" ref={scroller} tabIndex={0} role="group" aria-label="Hours of the day">
        <div className="cv-top">
          <div className="cv-dates" style={days.length === 1 ? { "--cols": "repeat(7, minmax(0, 1fr))" } : undefined}>
            <span className="cv-corner" />
            {strip.map((d) => (
              <button key={d} type="button" className={`cv-date ${dayClass(d)}`} aria-pressed={d === picked}
                aria-current={d === today ? "date" : undefined} aria-label={longDay(d)} onClick={() => onPick(d)}>
                <span className="cv-date-name">{weekdayText(d)}</span>
                <span className="cv-date-num">{dayNumber(d)}</span>
              </button>
            ))}
          </div>
          <div className="cv-allday">
            <span className="cv-allday-label">All day</span>
            <div className="cv-bars">
              {shown.map((b) => (
                <CalendarItem key={b.item.key} item={b.item} onOpen={onOpen} past={b.item.last < today}
                  className={`cv-bar ${b.before ? "from-before" : ""} ${b.after ? "goes-on" : ""}`}
                  style={{ gridColumn: `${b.col + 1} / span ${b.span}`, gridRow: b.lane + 1 }} />
              ))}
              {lanes > LANES && (
                <button type="button" className="cv-more" style={{ gridRow: (allLanes ? lanes : LANES) + 1 }} aria-expanded={allLanes}
                  onClick={() => setAllLanes((s) => !s)}>
                  <Icon name="down" size={13} /> {allLanes ? "Show fewer" : `${hidden} more`}
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="cv-body">
          <div className="cv-hours" aria-hidden="true">
            {HOURS.map((h) => <span key={h} className="cv-hour"><span>{h > 0 && hourText(h)}</span></span>)}
          </div>
          {days.map((d) => (
            <div key={d} className={`cv-day ${dayClass(d)}`}>
              <div className="cv-slots" aria-hidden="true">
                {HOURS.map((h) => (d > today || (d === today && h * 60 > minute)
                  ? <div key={h} className="cv-slot is-free" title={`Add an event at ${hourText(h)}`} onClick={() => onAddAt(d, hourText(h))} />
                  : <div key={h} className="cv-slot" />))}
              </div>
              {timedBlocks(items, d).map(({ item, top, end, depth, holds, split, room, left, width }) => (
                <CalendarItem key={item.key} item={item} onOpen={onOpen}
                  past={d < today || (d === today && item.end <= minute)}
                  className={`cv-block ${end - top < 45 ? "is-short" : ""} ${split ? "is-split" : ""} ${depth ? "is-inside" : ""} ${holds && room < TIGHT ? "is-tight" : ""} ${room < 100 ? "is-low" : ""}`}
                  style={{
                    "--from": top / 60, "--long": (end - top) / 60, "--lines": titleLines(room, holds && room < TIGHT), zIndex: depth,
                    "--left": `calc(${left[0] * 100}% + ${left[1]}px)`, "--width": `calc(${width[0] * 100}% + ${width[1]}px)`,
                  }} />
              ))}
              {d === today && <div className="cv-now" style={{ "--from": minute / 60 }} aria-hidden="true" />}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
