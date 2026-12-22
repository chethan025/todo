import { useState } from "react";
import TimeField from "./TimeField";
import { formatTime, isOneDay, minutes, timeOf } from "../lib/date";

// A task's time, from and to, both optional. On a one-day task: that day's
// hours. On a longer one: when it starts on its first day and when it's due
// on its last. onChange({ task_time, task_end_time }).
export default function TimeRange({ task, onChange }) {
  const [wrong, setWrong] = useState(false);
  const oneDay = isOneDay(task);
  const from = formatTime(task.task_time);
  const to = formatTime(task.task_end_time);

  const send = (next) => { setWrong(false); onChange({ task_time: from, task_end_time: to, ...next }); };
  // Moving a one-day task's start keeps its length, within the day.
  const setFrom = (v) => {
    let end = to;
    if (oneDay && v && to) {
      const moved = from ? minutes(to) + minutes(v) - minutes(from) : minutes(to);
      end = moved > minutes(v) && moved < 1440 ? timeOf(moved) : "";
    }
    send({ task_time: v, task_end_time: end });
  };
  const setTo = (v) => {
    if (oneDay && v && from && v <= from) return setWrong(true);
    send({ task_end_time: v });
  };

  return (
    <div className="time-range">
      <TimeField label={oneDay ? "From" : "Start time"} value={from} onChange={setFrom} />
      <TimeField label={oneDay ? "To" : "Due time"} value={to} onChange={setTo} />
      {wrong && <p className="time-wrong" role="alert">The end has to be after {from}.</p>}
    </div>
  );
}
