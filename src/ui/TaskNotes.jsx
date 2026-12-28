import { useState } from "react";
import useLoader from "../hooks/useLoader";
import useNotesOrder from "../hooks/useNotesOrder";
import { taskNotes } from "../lib/api";
import DragHandle from "./DragHandle";
import { formatDate, localDate, relativeDay } from "../lib/date";
import DateRangePicker from "./DateRangePicker";
import Icon from "./Icon";
import LoadFailed from "./LoadFailed";
import Markdown from "./Markdown";
import MarkdownField from "./MarkdownField";
import NoteGroups from "./NoteGroups";
import ReadMore from "./ReadMore";

// A note's text, and its date: today unless you pick another ("Set date"),
// which most notes don't need.
function NoteForm({ initial, submitLabel, onSubmit, onCancel }) {
  const today = localDate();
  const [body, setBody] = useState(initial?.body ?? "");
  const [date, setDate] = useState(initial?.note_date ?? today);
  const [pickDate, setPickDate] = useState(Boolean(initial && initial.note_date !== today));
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
        if (ok && !initial) { setBody(""); setDate(today); setPickDate(false); }
      }}
    >
      <MarkdownField rows={2} value={body} onChange={setBody} placeholder="Write a note…" ariaLabel="Note" />
      <div className="note-form-row">
        {pickDate ? (
          <div className="note-date">
            <DateRangePicker mode="single" required label="Note date" start={date} onChange={({ start }) => setDate(start)} />
          </div>
        ) : (
          <button type="button" className="link-btn note-date-toggle" onClick={() => setPickDate(true)}>
            <Icon name="calendar" size={14} /> Set date
          </button>
        )}
        <span className="spacer" />
        {onCancel && <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel}>Cancel</button>}
        <button className="btn btn-primary btn-sm" disabled={!body.trim() || saving} title={body.trim() ? undefined : "Write something first"}>{submitLabel}</button>
      </div>
    </form>
  );
}

// The dated notes of one task: add as many as you like, edit or delete each.
// Pinned notes come first; both groups can be dragged into any order.
// api / table: another notes table with the same columns (e.g. event notes).
export default function TaskNotes({ taskId, onChanged, api = taskNotes, table = "task_notes" }) {
  const notes = useLoader(() => api.load(taskId), `${table}:${taskId}`);
  const { loading, reload } = notes;
  const [editing, setEditing] = useState(null);
  const changed = () => { reload(); onChanged?.(); };

  const all = notes.data ?? [];
  // Never dragged: latest note date first (the order the API returns).
  const order = useNotesOrder({
    notes: all, compare: (a, b) => all.indexOf(a) - all.indexOf(b), table, pin: api.pin, loader: notes,
  });

  const renderNote = (n, drag) => (
    <li key={n.id} className={`note ${n.pinned ? "pinned" : ""}`}>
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
            {drag && <DragHandle {...drag} id={n.id} label={`note from ${formatDate(n.note_date)}`} />}
            <span className="note-when" title={formatDate(n.note_date)}>{relativeDay(n.note_date)}</span>
            {n.updated_at && n.updated_at.slice(0, 19) !== n.created_at.slice(0, 19) && <span className="muted small">edited</span>}
            <span className="spacer" />
            <button type="button" className={`icon-btn sm note-pin ${n.pinned ? "on" : ""}`} aria-pressed={Boolean(n.pinned)}
              aria-label={n.pinned ? "Unpin note" : "Pin note to the top"} title={n.pinned ? "Unpin" : "Pin to top"}
              onClick={() => order.togglePin(n)}>
              <Icon name="pin" size={15} filled={Boolean(n.pinned)} />
            </button>
            <button type="button" className="icon-btn sm" aria-label="Edit note" onClick={() => setEditing(n.id)}>
              <Icon name="edit" size={15} />
            </button>
            <button type="button" className="icon-btn sm danger" aria-label="Delete note" onClick={async () => {
              if (await api.remove(n.id)) changed();
            }}>
              <Icon name="trash" size={15} />
            </button>
          </div>
          <ReadMore>
            <Markdown text={n.body} className="note-body" onChange={async (next) => {
              const ok = await api.update(n.id, { body: next, note_date: n.note_date });
              if (ok) reload();
              return ok;
            }} />
          </ReadMore>
        </>
      )}
    </li>
  );

  return (
    <div className="notes">
      <NoteForm submitLabel="Add note" onSubmit={async (v) => {
        const ok = await api.add(taskId, v);
        if (ok) changed();
        return ok;
      }} />

      {loading ? null : notes.failed ? <LoadFailed loader={notes} /> : all.length === 0 ? (
        <p className="muted small">No notes yet.</p>
      ) : (
        <div className="note-groups">
          <NoteGroups order={order} render={renderNote} />
        </div>
      )}
    </div>
  );
}
