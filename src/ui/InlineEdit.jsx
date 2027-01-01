import { useState } from "react";
import Markdown from "./Markdown";
import MarkdownField from "./MarkdownField";
import ReadMore from "./ReadMore";

// Click-to-edit text, used in the task editor.

// A title: shown as text; a click (or Enter) turns it into a box. Enter or
// leaving the box saves, Escape cancels. onSave(text) returns true on success.
export function InlineTitle({ value, onSave, className = "", label = "Title" }) {
  const [draft, setDraft] = useState(null);
  const commit = async () => {
    const next = draft?.trim();
    setDraft(null);
    if (next && next !== value) await onSave(next);
  };
  if (draft != null) {
    return (
      <input className={`inline-title-input ${className}`} value={draft} aria-label={label} autoFocus
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") { e.preventDefault(); commit(); }
          if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); setDraft(null); }
        }} />
    );
  }
  return (
    <button type="button" className={`inline-title ${className}`} title="Click to edit" aria-label={`${label}: ${value}. Edit`}
      onClick={() => setDraft(value)}>
      <Markdown text={value} inline noLinks />
    </button>
  );
}

// A description: the formatted text (checkboxes in it can be ticked); a
// click anywhere else on it opens the editor, with Save and Cancel.
// onSave(text) returns true on success.
export function InlineDescription({ value, onSave, placeholder = "Add a description…" }) {
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  if (draft != null) {
    return (
      <div className="inline-desc-edit"
        onKeyDown={(e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); setDraft(null); } }}>
        <MarkdownField rows={3} tall value={draft} onChange={setDraft} placeholder="Details" ariaLabel="Description" autoFocus />
        <div className="actions">
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDraft(null)}>Cancel</button>
          <button type="button" className="btn btn-primary btn-sm" disabled={saving} onClick={async () => {
            setSaving(true);
            const ok = await onSave(draft.trim());
            setSaving(false);
            if (ok !== false) setDraft(null);
          }}>Save</button>
        </div>
      </div>
    );
  }
  if (!value) {
    return <button type="button" className="inline-desc-empty" onClick={() => setDraft("")}>{placeholder}</button>;
  }
  return (
    <div className="inline-desc" title="Click to edit"
      onClick={(e) => {
        // Links and checkboxes inside keep working.
        if (e.target.closest("a, input, button, label")) return;
        if (window.getSelection()?.toString()) return; // selecting text
        setDraft(value);
      }}>
      {/* Shorter on a low screen, so the notes below still show. */}
      <ReadMore lines={window.innerHeight < 720 ? 5 : 7}><Markdown text={value} className="task-desc" onChange={onSave} /></ReadMore>
      <button type="button" className="link-btn inline-desc-btn" onClick={() => setDraft(value)}>Edit description</button>
    </div>
  );
}
