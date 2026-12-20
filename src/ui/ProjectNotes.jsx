import { useEffect, useRef, useState } from "react";
import useLoader from "../hooks/useLoader";
import { projectNotes, setSortOrders, bySortOrder } from "../lib/api";
import useSortable from "../hooks/useSortable";
import DragHandle from "./DragHandle";
import { updatedText } from "../lib/date";
import Icon from "./Icon";
import Markdown from "./Markdown";
import MarkdownField from "./MarkdownField";


// A one-line title that wraps and grows instead of being cut off.
// Enter saves (titles have no line breaks).
function TitleInput({ value, onChange }) {
  const fit = (el) => {
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + 2}px`;
  };
  return (
    <textarea className="title-input" rows={1} ref={fit} value={value} placeholder="Note title" aria-label="Note title"
      onChange={(e) => { onChange(e.target.value.replace(/\n/g, " ")); fit(e.target); }}
      onKeyDown={(e) => {
        if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); }
      }} />
  );
}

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
      <TitleInput value={title} onChange={setTitle} />
      <MarkdownField rows={3} value={details} onChange={setDetails} placeholder="Details (optional)" ariaLabel="Note details" />
      <div className="note-form-row">
        <span className="spacer" />
        {onCancel && <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel}>Cancel</button>}
        <button className="btn btn-primary btn-sm" disabled={!title.trim() || saving}>{submitLabel}</button>
      </div>
    </form>
  );
}

// A project's notes, or (with api={notes}) the Notes page: each shows its
// title and when it was last updated; tap one to see its details, edit or
// delete it. Shows nothing if the notes can't be loaded (e.g. the table
// doesn't exist yet).
export default function ProjectNotes({ projectId = null, focusId = null, api = projectNotes }) {
  const { data, loading, reload, setData } = useLoader(() => api.load(projectId), `${api.table}:${projectId}`);
  const [open, setOpen] = useState(focusId);
  const focusRef = useRef(null);
  useEffect(() => {
    if (focusId && !loading) focusRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [focusId, loading]);
  const [editing, setEditing] = useState(null);
  const [adding, setAdding] = useState(false);

  // Pinned notes first. Within each group: the dragged order, then notes
  // never dragged, newest change first.
  const all = data ?? [];
  const newestFirst = (a, b) => b.updated_at.localeCompare(a.updated_at);
  const pinned = all.filter((n) => n.pinned).sort(bySortOrder(newestFirst, true));
  const others = all.filter((n) => !n.pinned).sort(bySortOrder(newestFirst, true));
  const notes = [...pinned, ...others];

  const reorder = (group) => async (ids) => {
    setData((list) => list.map((n) => (ids.includes(n.id) ? { ...n, sort_order: ids.indexOf(n.id) } : n)));
    if (!(await setSortOrders(api.table, ids, group))) reload();
  };
  const { listRef: pinnedRef, start: pinnedStart, keyDown: pinnedKey } = useSortable(pinned.map((n) => n.id), reorder(pinned));
  const { listRef: othersRef, start: othersStart, keyDown: othersKey } = useSortable(others.map((n) => n.id), reorder(others));

  // A newly pinned note goes to the top of the pinned ones; an unpinned one
  // to the top of the rest.
  const togglePin = async (n) => {
    const target = n.pinned ? others : pinned;
    const top = Math.min(0, ...target.map((x) => x.sort_order ?? 0)) - 1;
    setData((list) => list.map((x) => (x.id === n.id ? { ...x, pinned: !n.pinned, sort_order: top } : x)));
    if (!(await api.pin(n.id, !n.pinned, top))) reload();
  };

  if (!loading && data === null) return null;

  const renderNote = (n, dragStart, dragKey, draggable) => {
    const isOpen = open === n.id;
    return (
      <li key={n.id} ref={n.id === focusId ? focusRef : undefined} className={`pnote ${isOpen ? "open" : ""} ${n.pinned ? "pinned" : ""} ${n.id === focusId ? "focused" : ""}`}>
        {editing === n.id ? (
          <NoteForm initial={n} submitLabel="Save" onCancel={() => setEditing(null)}
            onSubmit={async (v) => {
              const ok = await api.update(n.id, v);
              if (ok) { setEditing(null); reload(); }
              return ok;
            }} />
        ) : (
          <>
            <div className="pnote-row">
              {draggable && <DragHandle start={dragStart} keyDown={dragKey} id={n.id} label={n.title} />}
              <button type="button" className="pnote-head" aria-expanded={isOpen}
                onClick={() => setOpen(isOpen ? null : n.id)}>
                <span className="pnote-title"><Markdown text={n.title} inline noLinks /></span>
                <span className="pnote-date">{updatedText(n.updated_at)}</span>
              </button>
              {isOpen && (
                <button type="button" className="pin-btn edit-btn" aria-label={`Edit "${n.title}"`} title="Edit note"
                  onClick={() => setEditing(n.id)}>
                  <Icon name="edit" size={15} />
                </button>
              )}
              <button type="button" className={`pin-btn ${n.pinned ? "on" : ""}`} aria-pressed={Boolean(n.pinned)}
                aria-label={n.pinned ? `Unpin "${n.title}"` : `Pin "${n.title}" to the top`} title={n.pinned ? "Unpin" : "Pin to top"}
                onClick={() => togglePin(n)}>
                <Icon name="pin" size={15} filled={Boolean(n.pinned)} />
              </button>
              <button type="button" className="pin-btn chevron-btn" aria-expanded={isOpen}
                aria-label={isOpen ? `Close "${n.title}"` : `Open "${n.title}"`} title={isOpen ? "Close" : "Open"}
                onClick={() => setOpen(isOpen ? null : n.id)}>
                <Icon name="right" size={16} className="pnote-chevron" />
              </button>
            </div>
            {isOpen && (
              <div className="pnote-body">
                {n.details ? <Markdown text={n.details} className="note-body" onChange={async (next) => {
                  const ok = await api.update(n.id, { title: n.title, details: next });
                  if (ok) reload();
                  return ok;
                }} /> : <p className="muted small">No details.</p>}
                <div className="pnote-actions">
                  <button type="button" className="btn btn-ghost btn-sm danger" onClick={async () => {
                    if (await api.remove(n.id)) reload();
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
  };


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
          const ok = await api.add(projectId, v);
          if (ok) { setAdding(false); reload(); }
          return ok;
        }} />
      )}

      {loading ? null : notes.length === 0 ? (
        !adding && <p className="muted small">No notes yet.</p>
      ) : (
        <>
          {pinned.length > 0 && <ul className="note-list pinned-notes" ref={pinnedRef}>{pinned.map((n) => renderNote(n, pinnedStart, pinnedKey, pinned.length > 1))}</ul>}
          {others.length > 0 && <ul className="note-list" ref={othersRef}>{others.map((n) => renderNote(n, othersStart, othersKey, others.length > 1))}</ul>}
        </>
      )}
    </section>
  );
}
