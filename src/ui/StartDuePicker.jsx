import DateRangePicker from "./DateRangePicker";

// A task's dates in one calendar: tap the start day, then the due day
// (Start → Due), or apply after one tap for a one-day task. The task shows
// on every day from start to due. onChange({ date, due_date }).
// A task that only has a due date shows it as a one-day span.
export default function StartDuePicker({ date, due, onChange, required = false }) {
  const start = date || due || "";
  const end = date && due && due !== date ? due : "";
  return (
    <div className="start-due" title="Start → Due: the task shows on every day in between.">
      <DateRangePicker label="Start → Due" placeholder="Pick a day, or a start and due date" start={start} end={end}
        required={required}
        onChange={({ start: s, end: e }) => onChange({ date: s, due_date: e || "" })} />
    </div>
  );
}
