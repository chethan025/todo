import { useEffect, useRef, useState } from "react";
import Checkbox from "./Checkbox";
import Icon from "./Icon";
import Markdown from "./Markdown";

// One task row: optional tick box, title, meta line, and an optional
// panel that opens when the row is clicked.
// focused: open it and scroll to it (e.g. when coming from search).
// handle: an optional drag handle, shown first.
export default function TaskItem({ title, meta, tag, done, completed, onToggle, children, badge, focused = false, handle }) {
  const [open, setOpen] = useState(focused && Boolean(children));
  const ref = useRef(null);
  useEffect(() => {
    if (focused) ref.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [focused]);
  const expandable = Boolean(children);

  return (
    <li ref={ref} className={`task ${done ? "done" : ""} ${open ? "open" : ""} ${focused ? "focused" : ""}`}>
      <div
        className="task-row"
        onClick={expandable ? () => setOpen((o) => !o) : undefined}
        role={expandable ? "button" : undefined}
        tabIndex={expandable ? 0 : undefined}
        aria-expanded={expandable ? open : undefined}
        onKeyDown={expandable ? (e) => {
          if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            setOpen((o) => !o);
          }
        } : undefined}
      >
        {handle}
        {onToggle && (
          <Checkbox checked={done} onChange={onToggle} label={`Mark "${title}" ${done ? "not done" : "done"}`} />
        )}
        <div className="task-main">
          <span className="task-title"><Markdown text={title} inline /></span>
          {(meta || tag || (done && completed)) && (
            <span className="task-meta">
              {done && completed && <span className="completed-on"><Icon name="check" size={12} />{completed}</span>}
              {tag}
              {meta && <span className="task-meta-text">{typeof meta === "string" ? <Markdown text={meta} inline /> : meta}</span>}
            </span>
          )}
        </div>
        {badge}
        {expandable && <Icon name="right" size={16} className="chevron" />}
      </div>
      {open && <div className="task-panel">{children}</div>}
    </li>
  );
}
