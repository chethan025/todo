import { useState } from "react";
import useLoader from "../hooks/useLoader";
import { taskNotes } from "../lib/api";
import { formatDate, localDate, relativeDay } from "../lib/date";
import DateRangePicker from "./DateRangePicker";
import Icon from "./Icon";

function NoteForm({ initial, submitLabel, onSubmit, onCancel }) {
  const [body, setBody] = useState(initial?.body ?? "");
  const [date, setDate] = useState(initial?.note_date ?? localDate());
  const [saving, setSaving] = useState(false);
  return (
    <form
      className="note-form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!body.trim() || saving) return;
        setSaving(true);
        const ok = await onSubmit({ body: body.trim(), note_date: date });
        setSaving(false);
        if (ok && !initial) setBody("");
      }}
    >
      <textarea rows={2} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write a note…" aria-label="Note" />
      <div className="note-form-row">
        <div className="note-date">
          <DateRangePicker mode="single" required label="Note date" start={date} onChange={({ start }) => setDate(start)} />
        </div>
        {onCancel && <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel}>Cancel</button>}
        <button className="btn btn-primary btn-sm" disabled={!body.trim() || saving}>{submitLabel}</button>
      </div>
    </form>
  );
}

// Dated notes: add as many as you like, edit or delete each.
// `api` picks the table (taskNotes or projectNotes from lib/api); `ownerId`
// is the task or project. `hideIfUnavailable` renders nothing if loading fails.
export default function TaskNotes({ taskId, ownerId = taskId, api = taskNotes, onChanged, hideIfUnavailable = false, className = "", children }) {
  const { data, loading, reload } = useLoader(() => api.load(ownerId), ownerId);
  const [editing, setEditing] = useState(null);
  const notes = data ?? [];
  const changed = () => { reload(); onChanged?.(); };

  if (hideIfUnavailable && !loading && data === null) return null;

  return (
    <div className={`notes ${className}`}>
      {children}
      <NoteForm submitLabel="Add note" onSubmit={async (v) => {
        const ok = await api.add(ownerId, v);
        if (ok) changed();
        return ok;
      }} />

      {loading ? null : notes.length === 0 ? (
        <p className="muted small">No notes yet.</p>
      ) : (
        <ul className="note-list">
          {notes.map((n) => (
            <li key={n.id} className="note">
              {editing === n.id ? (
                <NoteForm initial={n} submitLabel="Save" onCancel={() => setEditing(null)}
                  onSubmit={async (v) => {
                    const ok = await api.update(n.id, v);
                    if (ok) { setEditing(null); reload(); }
                    return ok;
                  }} />
              ) : (
                <>
                  <div className="note-head">
                    <span className="note-when" title={formatDate(n.note_date)}>{relativeDay(n.note_date)}</span>
                    {n.updated_at && n.updated_at.slice(0, 19) !== n.created_at.slice(0, 19) && <span className="muted small">edited</span>}
                    <span className="spacer" />
                    <button type="button" className="icon-btn sm" aria-label="Edit note" onClick={() => setEditing(n.id)}>
                      <Icon name="edit" size={15} />
                    </button>
                    <button type="button" className="icon-btn sm danger" aria-label="Delete note" onClick={async () => {
                      if (window.confirm("Delete this note?") && (await api.remove(n.id))) changed();
                    }}>
                      <Icon name="trash" size={15} />
                    </button>
                  </div>
                  <p className="note-body">{n.body}</p>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
