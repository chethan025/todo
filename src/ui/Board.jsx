import { useState } from "react";
import { STATUSES, statusLabel } from "../lib/status";
import Checkbox from "./Checkbox";
import Markdown from "./Markdown";
import Icon from "./Icon";
import { DueBadge } from "./TaskBits";

const NONE = "";

// A project's todos as a Kanban board: one column per status. Drag a card
// to another column (mouse), or use its "Move to" menu (any device), to
// change its status. Columns show for the statuses in use; "Add column"
// shows an empty one to drag into.
// - onStatus(task, status), onToggle(task, done), onOpen(task)
export default function Board({ tasks, onStatus, onToggle, onOpen, today }) {
  const [extra, setExtra] = useState([]); // empty columns you added
  const [dragId, setDragId] = useState(null);
  const [over, setOver] = useState(null);

  const used = new Set(tasks.map((t) => t.status ?? NONE));
  const columns = [NONE, ...STATUSES.map((s) => s.value)].filter((s) => s === NONE || used.has(s) || extra.includes(s));
  const addable = STATUSES.filter((s) => !columns.includes(s.value));

  const drop = (status) => (e) => {
    e.preventDefault();
    const task = tasks.find((t) => t.id === (e.dataTransfer.getData("text/plain") || dragId));
    setDragId(null);
    setOver(null);
    if (task && (task.status ?? NONE) !== status) onStatus(task, status || null);
  };

  return (
    <div className="board" role="list" aria-label="Board">
      {columns.map((status) => {
        const items = tasks.filter((t) => (t.status ?? NONE) === status);
        return (
          <section key={status || "none"} role="listitem" aria-label={status ? statusLabel(status) : "No status"}
            className={`board-col ${status ? `st-${status}` : "st-none"} ${over === status ? "drop" : ""}`}
            onDragOver={(e) => { e.preventDefault(); setOver(status); }}
            onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOver(null); }}
            onDrop={drop(status)}>
            <h3 className="board-col-head">
              <span className="board-dot" aria-hidden="true" />
              {status ? statusLabel(status) : "No status"}
              <span className="count">{items.length}</span>
            </h3>
            <ul className="board-cards">
              {items.map((t) => (
                <li key={t.id} className={`board-card ${t.completed ? "done" : ""} ${dragId === t.id ? "dragging" : ""}`}
                  draggable onDragStart={(e) => { e.dataTransfer.setData("text/plain", t.id); e.dataTransfer.effectAllowed = "move"; setDragId(t.id); }}
                  onDragEnd={() => { setDragId(null); setOver(null); }}>
                  <div className="board-card-top">
                    <Checkbox checked={t.completed} onChange={(d) => onToggle(t, d)} label={`Mark "${t.title}" ${t.completed ? "not done" : "done"}`} />
                    <button type="button" className="task-title task-open" onClick={() => onOpen(t)} aria-haspopup="dialog">
                      <Markdown text={t.title} inline noLinks />
                    </button>
                  </div>
                  <div className="board-card-foot">
                    <DueBadge task={t} today={today} />
                    <label className="board-move" title="Move to another column">
                      <Icon name="arrow" size={14} />
                      <span className="sr-only">Move "{t.title}" to</span>
                      <select value={t.status ?? NONE} onChange={(e) => onStatus(t, e.target.value || null)}>
                        <option value={NONE}>No status</option>
                        {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                      </select>
                    </label>
                  </div>
                </li>
              ))}
              {items.length === 0 && <li className="board-empty">Drop a card here</li>}
            </ul>
          </section>
        );
      })}
      {addable.length > 0 && (
        <label className="board-add">
          <Icon name="plus" size={16} /> Add column
          <select value="" aria-label="Add a column" onChange={(e) => e.target.value && setExtra((x) => [...x, e.target.value])}>
            <option value="">Add column…</option>
            {addable.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </label>
      )}
    </div>
  );
}
