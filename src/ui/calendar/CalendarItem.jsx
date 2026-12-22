import Icon from "../Icon";
import { plainText } from "../../lib/text";
import { taskDateText } from "../../lib/date";

// One thing on the calendar: a block at its time, a bar in the all-day row,
// or a line in a month's week (starts, ends: its first and last
// day are in this piece, which then shows its start and due time). Tasks open here; events and routines open on
// their own page. Its colour is --k (styles/calendar.css): the kind's, or
// the project's.
export default function CalendarItem({ item, onOpen, className = "", style, past = false, starts = true, ends = true }) {
  const title = plainText(item.title);
  const props = {
    className: `cv-item is-${item.kind} ${item.done ? "is-done" : ""} ${past ? "is-past" : ""} ${className}`,
    style: { ...style, ...(item.color ? { "--k": item.color } : null) },
    title: [title, item.task && item.endTime ? taskDateText(item.task) : item.time, item.project?.name].filter(Boolean).join(" · "),
  };
  const inside = (
    <>
      <span className="cv-item-title">
        {item.done && <Icon name="check" size={13} />}
        {title}
        {item.done && <span className="sr-only"> (done)</span>}
      </span>
      {starts && item.time && <span className="cv-item-time">{item.time}</span>}
      {ends && item.endTime && <span className="cv-item-time is-end"><span className="sr-only">due </span>{item.endTime}</span>}
    </>
  );
  return item.task
    ? <button type="button" aria-haspopup="dialog" onClick={() => onOpen(item.task)} {...props}>{inside}</button>
    : <a href={item.href} {...props}>{inside}</a>;
}
