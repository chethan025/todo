import { localDate } from "../../lib/date";
import { dayNumber, isOn, longDay, monthLines, weekdayText, weekNumber } from "../../lib/calendar";
import CalendarItem from "./CalendarItem";

const ROOM = 3; // lines in a week before "+N more"
const THREADS = 2; // thin lines on phones

// A month of weeks, with the week numbers down the side. A day's number
// opens it in the week view. An item over several days is one bar across
// them. Phones show thin lines and dots instead of titles, and picking a day
// lists it underneath. Routines are left out: they repeat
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
        {weeks.map((week) => {
          // Phones: the longer items as thin lines, the rest as dots.
          const { lines, hidden } = narrow
            ? monthLines(list.filter((i) => i.last > i.first), week, THREADS + 1)
            : monthLines(list, week, ROOM);
          const shown = narrow ? lines.filter((l) => l.lane < THREADS) : lines;
          return (
            <div key={week[0]} className="cv-month-week">
              <span className="cv-weekno" title={`Week ${weekNumber(week[0])}`}>{weekNumber(week[0])}</span>
              {week.map((d, c) => {
                const on = list.filter((i) => isOn(i, d));
                return (
                  <div key={d} style={{ "--col": c }} className={`cv-cell ${d.slice(0, 7) === month ? "" : "is-out"} ${d === today ? "is-today" : ""} ${d === picked ? "is-picked" : ""}`}>
                    <button type="button" className="cv-cell-num" aria-pressed={narrow ? d === picked : undefined}
                      aria-label={`${longDay(d)}${on.length ? `, ${on.length} ${on.length === 1 ? "item" : "items"}` : ""}`}
                      aria-current={d === today ? "date" : undefined} onClick={() => (narrow ? onPick(d) : onShowDay(d))}>
                      <span>{dayNumber(d)}</span>
                    </button>
                    {narrow && <Dots items={on.filter((i) => !shown.some((l) => l.item === i && l.col <= c && l.col + l.span > c))} />}
                  </div>
                );
              })}
              {shown.map((l) => {
                const place = { "--col": l.col, "--span": l.span, "--lane": l.lane };
                const key = `${l.item.key}-${l.col}`;
                const cut = `${l.before ? "from-before" : ""} ${l.after ? "goes-on" : ""}`;
                return narrow
                  ? <i key={key} aria-hidden="true" className={`cv-thread is-${l.item.kind} ${cut}`} style={{ ...place, ...(l.item.color && { "--k": l.item.color }) }} />
                  : <CalendarItem key={key} item={l.item} onOpen={onOpen} past={week[l.col + l.span - 1] < today} starts={!l.before} ends={!l.after}
                      className={`cv-line ${cut}`} style={place} />;
              })}
              {!narrow && hidden.map((h, c) => h.length > 0 && (
                <button key={week[c]} type="button" className="cv-more" style={{ "--col": c, "--lane": ROOM - 1 }}
                  aria-label={`${h.length} more on ${longDay(week[c])}`} onClick={() => onShowDay(week[c])}>+{h.length} more</button>
              ))}
            </div>
          );
        })}
      </div>
      {narrow && (
        <section className="cv-picked" aria-live="polite">
          <h2>{longDay(picked)}</h2>
          {pickedItems.length === 0 ? <p className="muted">Nothing on this day.</p>
            : pickedItems.map((i) => <CalendarItem key={i.key} item={i} onOpen={onOpen} className="cv-line" starts={i.first === picked} ends={i.last === picked} />)}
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
