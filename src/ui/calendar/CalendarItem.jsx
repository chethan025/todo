import Icon from "../Icon";
import { plainText } from "../../lib/text";

// One thing on the calendar: a block at its time, a bar in the all-day row,
// or a line in a month's day. Tasks open here; events and routines open on
// their own page. Its colour is --k (styles/calendar.css): the kind's, or
// the project's.
export default function CalendarItem({ item, onOpen, className = "", style, past = false, showTime = true }) {
  const title = plainText(item.title);
  const props = {
    className: `cv-item is-${item.kind} ${item.done ? "is-done" : ""} ${past ? "is-past" : ""} ${className}`,
    style: { ...style, ...(item.color ? { "--k": item.color } : null) },
    title: [title, item.time, item.project?.name].filter(Boolean).join(" · "),
  };
  const inside = (
    <>
      <span className="cv-item-title">
        {item.done && <Icon name="check" size={13} />}
        {title}
        {item.done && <span className="sr-only"> (done)</span>}
      </span>
      {showTime && item.time && <span className="cv-item-time">{item.time}</span>}
    </>
  );
  return item.task
    ? <button type="button" aria-haspopup="dialog" onClick={() => onOpen(item.task)} {...props}>{inside}</button>
    : <a href={item.href} {...props}>{inside}</a>;
}
