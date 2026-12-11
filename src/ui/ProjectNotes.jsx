import { useEffect, useRef, useState } from "react";
import useLoader from "../hooks/useLoader";
import { projectNotes } from "../lib/api";
import { updatedText } from "../lib/date";
import Icon from "./Icon";
import Markdown from "./Markdown";

function NoteForm({ initial, submitLabel, onSubmit, onCancel }) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [details, setDetails] = useState(initial?.details ?? "");
  const [saving, setSaving] = useState(false);
  return (
    <form
      className="note-form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!title.trim() || saving) return;
        setSaving(true);
        const ok = await onSubmit({ title: title.trim(), details: details.trim() || null });
        setSaving(false);
        if (ok && !initial) { setTitle(""); setDetails(""); }
      }}
    >
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Note title" aria-label="Note title" />
      <textarea rows={3} value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Details (optional)" aria-label="Note details" />
      <div className="note-form-row">
        <span className="spacer" />
        {onCancel && <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel}>Cancel</button>}
        <button className="btn btn-primary btn-sm" disabled={!title.trim() || saving}>{submitLabel}</button>
      </div>
    </form>
  );
}

// A project's notes: each shows its title and when it was last updated;
// tap one to see its details, edit or delete it.
// Shows nothing if the notes can't be loaded (e.g. the table doesn't exist yet).
export default function ProjectNotes({ projectId, focusId = null }) {
  const { data, loading, reload } = useLoader(() => projectNotes.load(projectId), projectId);
  const [open, setOpen] = useState(focusId);
  const focusRef = useRef(null);
  useEffect(() => {
    if (focusId && !loading) focusRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [focusId, loading]);
  const [editing, setEditing] = useState(null);
  const [adding, setAdding] = useState(false);

  if (!loading && data === null) return null;
  const notes = data ?? [];

  return (
    <section className="card project-notes">
      <div className="panel-head">
        <h2>Notes {notes.length > 0 && <span className="count">{notes.length}</span>}</h2>
        {!adding && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAdding(true)}>
            <Icon name="plus" size={16} /> Add note
          </button>
        )}
      </div>

      {adding && (
        <NoteForm submitLabel="Add note" onCancel={() => setAdding(false)} onSubmit={async (v) => {
          const ok = await projectNotes.add(projectId, v);
          if (ok) { setAdding(false); reload(); }
          return ok;
        }} />
      )}

      {loading ? null : notes.length === 0 ? (
        !adding && <p className="muted small">No notes yet.</p>
      ) : (
        <ul className="note-list">
          {notes.map((n) => {
            const isOpen = open === n.id;
            return (
              <li key={n.id} ref={n.id === focusId ? focusRef : undefined} className={`pnote ${isOpen ? "open" : ""} ${n.id === focusId ? "focused" : ""}`}>
                {editing === n.id ? (
                  <NoteForm initial={n} submitLabel="Save" onCancel={() => setEditing(null)}
                    onSubmit={async (v) => {
                      const ok = await projectNotes.update(n.id, v);
                      if (ok) { setEditing(null); reload(); }
                      return ok;
                    }} />
                ) : (
                  <>
                    <button type="button" className="pnote-head" aria-expanded={isOpen}
                      onClick={() => setOpen(isOpen ? null : n.id)}>
                      <span className="pnote-title"><Markdown text={n.title} inline noLinks /></span>
                      <span className="pnote-date">{updatedText(n.updated_at)}</span>
                      <Icon name="right" size={16} className="pnote-chevron" />
                    </button>
                    {isOpen && (
                      <div className="pnote-body">
                        {n.details ? <Markdown text={n.details} className="note-body" onChange={async (next) => {
                          const ok = await projectNotes.update(n.id, { title: n.title, details: next });
                          if (ok) reload();
                          return ok;
                        }} /> : <p className="muted small">No details.</p>}
                        <div className="pnote-actions">
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(n.id)}>
                            <Icon name="edit" size={15} /> Edit
                          </button>
                          <button type="button" className="btn btn-ghost btn-sm danger" onClick={async () => {
                            if (window.confirm(`Delete the note "${n.title}"?`) && (await projectNotes.remove(n.id))) reload();
                          }}>
                            <Icon name="trash" size={15} /> Delete
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
