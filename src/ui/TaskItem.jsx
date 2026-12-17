import { useEffect, useRef, useState } from "react";
import Checkbox from "./Checkbox";
import Icon from "./Icon";
import Markdown from "./Markdown";
import ChecklistCount from "./ChecklistCount";
import { progressOf } from "../lib/markdown";

// One task row: optional tick box, title, meta line, and an optional
// panel that opens when the row is clicked.
// focused: open it and scroll to it (e.g. when coming from search).
// handle: an optional drag handle, shown first.
// tags: the todo's tags; onTagClick(tag) makes them buttons (e.g. to filter).
// checklist: Markdown (the description) whose "- [ ]" items are counted,
// or the counts themselves ({ done, total }).
// status: a status pill (<StatusPicker>), shown first in the meta line.
export default function TaskItem({ title, meta, status, tag, tags, onTagClick, checklist, done, completed, onToggle, children, badge, focused = false, handle }) {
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
          {(meta || status || tag || tags?.length > 0 || (done && completed) || progressOf(checklist)) && (
            <span className="task-meta">
              {status}
              {done && completed && <span className="completed-on"><Icon name="check" size={12} />{completed}</span>}
              <ChecklistCount text={checklist} />
              {tag}
              {tags?.map((t) => onTagClick ? (
                <button key={t} type="button" className="todo-tag" title={`Show todos tagged #${t}`}
                  onClick={(e) => { e.stopPropagation(); onTagClick(t); }}
                  onKeyDown={(e) => e.stopPropagation()}>#{t}</button>
              ) : <span key={t} className="todo-tag">#{t}</span>)}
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
