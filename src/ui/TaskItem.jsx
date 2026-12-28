import { useEffect, useRef, useState } from "react";
import Checkbox from "./Checkbox";
import Markdown from "./Markdown";
import Icon from "./Icon";

const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// One task row: just the tick box, the title, the status and when it's due.
// Everything else (description, tags, project, notes…) lives in the task's
// editor, which the title opens (onOpen).
// - The title is the only control that opens the task, so the tick box and
//   the status pill never open it by accident (and screen readers see
//   separate controls, not one big button).
// - Ticking a task plays a short check-and-fade before it moves to the
//   completed list; the toast that follows has Undo.
// - meta: one short line under the title (e.g. a routine's time)
// - badge: a due badge, status: a status pill (<StatusPicker>), shown in that order
// - handle: an optional drag handle, shown first
// - gutter: a short label in the left margin (a routine's start time)
// - children: more about it below the row (e.g. a routine's notes in History)
// - focused: scroll to it and flash it (e.g. when coming from search)
export default function TaskItem({ title, gutter, meta, status, badge, done, onToggle, onOpen, handle, focused = false, className = "", children }) {
  const ref = useRef(null);
  const [completing, setCompleting] = useState(false);
  useEffect(() => {
    if (focused) ref.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [focused]);

  const toggle = (next) => {
    if (!next || reducedMotion()) return onToggle(next);
    setCompleting(true);
    setTimeout(() => {
      setCompleting(false);
      onToggle(true);
    }, 420);
  };

  const shownDone = done || completing;
  const titleNode = <Markdown text={title} inline noLinks={Boolean(onOpen)} />;

  return (
    <li ref={ref} data-task-row className={`task ${shownDone ? "done" : ""} ${completing ? "completing" : ""} ${focused ? "focused" : ""} ${className}`}>
      <div className="task-row">
        {handle}
        {gutter && <span className="task-gutter">{gutter}</span>}
        {onToggle && (
          <Checkbox checked={shownDone} onChange={toggle} label={`Mark "${title}" ${done ? "not done" : "done"}`} />
        )}
        <div className="task-main">
          {onOpen ? (
            <button type="button" className="task-title task-open" onClick={onOpen} aria-haspopup="dialog">
              {titleNode}
            </button>
          ) : (
            <span className="task-title">{titleNode}</span>
          )}
          {meta && <span className="task-meta">{meta}</span>}
        </div>
        {(status || badge) && <span className="task-side">{badge}{status}</span>}
        {onOpen && <Icon name="right" size={16} className="chevron" />}
      </div>
      {children}
    </li>
  );
}
