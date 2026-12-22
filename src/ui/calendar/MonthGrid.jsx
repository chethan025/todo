import { localDate } from "../../lib/date";
import { dayNumber, isOn, longDay, weekdayText, weekNumber } from "../../lib/calendar";
import CalendarItem from "./CalendarItem";

const ROOM = 3; // lines in a day before "+N"

// A month of weeks, with the week numbers down the side. A day's number
// opens it in the week view. Phones show dots instead of titles, and
// picking a day lists it underneath. Routines are left out: they repeat
// every day.
export default function MonthGrid({ weeks, month, picked, items, narrow, onPick, onOpen, onShowDay }) {
  const today = localDate();
  const list = items.filter((i) => i.kind !== "routine");
  const pickedItems = list.filter((i) => isOn(i, picked)).sort((a, b) => (a.start ?? -1) - (b.start ?? -1));
  return (
    <>
      <div className="cv-month">
        <div className="cv-month-head" aria-hidden="true">
          <span className="cv-weekno" />
          {weeks[0].map((d) => <span key={d}>{weekdayText(d)}</span>)}
        </div>
        {weeks.map((week) => (
          <div key={week[0]} className="cv-month-week">
            <span className="cv-weekno" title={`Week ${weekNumber(week[0])}`}>{weekNumber(week[0])}</span>
            {week.map((d) => {
              const on = list.filter((i) => isOn(i, d)).sort((a, b) => (a.start ?? -1) - (b.start ?? -1));
              const lines = on.length > ROOM ? on.slice(0, ROOM - 1) : on;
              return (
                <div key={d} className={`cv-cell ${d.slice(0, 7) === month ? "" : "is-out"} ${d === today ? "is-today" : ""} ${d === picked ? "is-picked" : ""}`}>
                  <button type="button" className="cv-cell-num" aria-pressed={narrow ? d === picked : undefined}
                    aria-label={`${longDay(d)}${on.length ? `, ${on.length} ${on.length === 1 ? "item" : "items"}` : ""}`}
                    aria-current={d === today ? "date" : undefined} onClick={() => (narrow ? onPick(d) : onShowDay(d))}>
                    <span>{dayNumber(d)}</span>
                  </button>
                  {narrow ? <Dots items={on} /> : (
                    <>
                      {lines.map((i) => <CalendarItem key={i.key} item={i} onOpen={onOpen} past={d < today} className="cv-line" showTime={i.start !== null} />)}
                      {on.length > lines.length && (
                        <button type="button" className="cv-more" onClick={() => onShowDay(d)}>+{on.length - lines.length} more</button>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      {narrow && (
        <section className="cv-picked" aria-live="polite">
          <h2>{longDay(picked)}</h2>
          {pickedItems.length === 0 ? <p className="muted">Nothing on this day.</p>
            : pickedItems.map((i) => <CalendarItem key={i.key} item={i} onOpen={onOpen} className="cv-line" />)}
        </section>
      )}
    </>
  );
}

// Up to three dots, one per kind or project.
export function Dots({ items }) {
  const dots = [...new Map(items.map((i) => [i.group, i])).values()].slice(0, 3);
  return (
    <span className="cv-dots" aria-hidden="true">
      {dots.map((i) => <i key={i.group} className={`is-${i.kind}`} style={i.color ? { "--k": i.color } : undefined} />)}
    </span>
  );
}
