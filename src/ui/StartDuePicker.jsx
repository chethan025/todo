import DateRangePicker from "./DateRangePicker";
import Icon from "./Icon";

const toast = (text) => window.dispatchEvent(new CustomEvent("app:toast", { detail: text }));

// A task's dates as one "Start → Due" pair. Start is the day work begins;
// Due is the deadline. A task with both shows on every day in between.
// Either may be empty. onChange({ date, due_date }).
export default function StartDuePicker({ date, due, onChange, required = false }) {
  const set = (next) => {
    if (next.date && next.due_date && next.due_date < next.date) {
      toast("The due date can't be before the start date.");
      return;
    }
    onChange(next);
  };
  return (
    <div className="start-due" title="Start: when you begin. Due: the deadline. The task shows on every day in between.">
      <div className="start-due-part">
        <span className="start-due-label">Start</span>
        <DateRangePicker mode="single" label="Start date" placeholder="No start" start={date}
          required={required && !due}
          onChange={({ start }) => set({ date: start, due_date: due })} />
      </div>
      <Icon name="arrow" size={16} className="start-due-arrow" />
      <div className="start-due-part">
        <span className="start-due-label">Due</span>
        <DateRangePicker mode="single" label="Due date" placeholder="No due date" start={due}
          onChange={({ start }) => set({ date, due_date: start })} />
      </div>
    </div>
  );
}
