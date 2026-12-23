import { useState } from "react";
import TimeField from "./TimeField";
import { formatTime, isOneDay, minutes, timeOf } from "../lib/date";

// A task's (or event's) hours, from and to, both optional. Over several days
// they're the same on each. onChange({ task_time, task_end_time }).
// event: with only a start, one over several days isn't the same hours daily.
export default function TimeRange({ task, event = false, onChange }) {
  const [wrong, setWrong] = useState(false);
  const from = formatTime(task.task_time);
  const to = formatTime(task.task_end_time);

  // The messages below don't come or go as a field is left: that would move the
  // save button from under the click that left it.
  const send = (next) => { setWrong(false); onChange({ task_time: from, task_end_time: to, ...next }); };
  // Moving the start keeps the task's length, within the day.
  const setFrom = (v) => {
    let end = to;
    if (v && to) {
      const moved = from ? minutes(to) + minutes(v) - minutes(from) : minutes(to);
      end = moved > minutes(v) && moved < 1440 ? timeOf(moved) : "";
    }
    send({ task_time: v, task_end_time: end });
  };
  const setTo = (v) => {
    if (v && from && v <= from) return setWrong(true);
    send({ task_end_time: v });
  };

  return (
    <div className="time-range">
      <TimeField label="From" value={from} onChange={setFrom} onType={() => setWrong(false)} />
      <TimeField label="To" value={to} onChange={setTo} onType={() => setWrong(false)} />
      {!isOneDay(task) && <p className="time-note">{event ? "With both, the same hours on each day." : "The same hours on each day."}</p>}
      {wrong && <p className="time-wrong" role="alert">The end has to be after {from}.</p>}
    </div>
  );
}
