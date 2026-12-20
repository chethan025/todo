import { useEffect, useRef, useState } from "react";
import useLoader from "../hooks/useLoader";
import { projectNotes, loadProjects, setSortOrders, bySortOrder } from "../lib/api";
import { tagCounts, hasTags } from "../lib/tags";
import useSortable from "../hooks/useSortable";
import DragHandle from "./DragHandle";
import { stampText, updatedText } from "../lib/date";
import Icon from "./Icon";
import Markdown from "./Markdown";
import MarkdownField from "./MarkdownField";
import TagInput from "./TagInput";
import { ProjectTag } from "./TaskBits";
import Skeleton from "./Skeleton";
import ReadMore from "./ReadMore";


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

// Title, details, tags and project. Hidden projects aren't offered (unless
// the note is already in one).
function NoteForm({ initial, projects, submitLabel, onSubmit, onCancel, tagSuggestions }) {
  const [f, setF] = useState({
    title: initial?.title ?? "",
    details: initial?.details ?? "",
    tags: initial?.tags ?? [],
    project_id: initial?.project_id ?? "",
  });
  const [saving, setSaving] = useState(false);
  const set = (key) => (value) => setF((s) => ({ ...s, [key]: value }));
  return (
    <form
      className="note-form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!f.title.trim() || saving) return;
        setSaving(true);
        const ok = await onSubmit({ ...f, title: f.title.trim(), details: f.details.trim() || null });
        setSaving(false);
        if (ok && !initial?.id) setF((s) => ({ ...s, title: "", details: "", tags: [] }));
      }}
    >
      <TitleInput value={f.title} onChange={set("title")} />
      <MarkdownField rows={3} value={f.details} onChange={set("details")} placeholder="Details (optional)" ariaLabel="Note details" />
      <TagInput value={f.tags} onChange={set("tags")} suggestions={tagSuggestions} />
      <div className="note-form-row">
        {projects && (
          <label className="note-project">
            <Icon name="folder" size={15} />
            <select value={f.project_id} aria-label="Project" onChange={(e) => set("project_id")(e.target.value)}>
              <option value="">No project</option>
              {projects.filter((p) => !p.hidden || p.id === f.project_id)
                .map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
        )}
        <span className="spacer" />
        {onCancel && <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel}>Cancel</button>}
        <button className="btn btn-primary btn-sm" disabled={!f.title.trim() || saving}>{submitLabel}</button>
      </div>
    </form>
  );
}

// A note's details, loaded when it's opened (lists leave them out). Shared
// by the open note and its edit form, and refreshed after an undo.
const useDetails = (id) => useLoader(() => projectNotes.loadDetails(id), `note-details:${id}`);

// The edit form, once the details are in.
function EditNote({ note, onSaved, ...formProps }) {
  const details = useDetails(note.id);
  if (details.loading) return <Skeleton rows={2} />;
  // Without the details, saving would clear them: don't offer the form.
  if (details.data == null) {
    return <p className="muted small">Couldn't load this note. <button type="button" className="link-btn" onClick={formProps.onCancel}>Close</button></p>;
  }
  return (
    <NoteForm initial={{ ...note, details: details.data ?? "" }} {...formProps} submitLabel="Save"
      onSubmit={async (v) => {
        const ok = await projectNotes.update(note.id, v);
        if (ok) { details.reload(); onSaved(); }
        return ok;
      }} />
  );
}

// An open note's details; ticking a checklist item saves them.
function NoteDetails({ note, onSaved }) {
  const details = useDetails(note.id);
  if (details.loading) return <Skeleton rows={2} />;
  if (!details.data) return <p className="muted small">No details.</p>;
  return (
    <ReadMore>
      <Markdown text={details.data} className="note-body" onChange={async (next) => {
        details.setData(() => next);
        const ok = await projectNotes.update(note.id, { ...note, details: next });
        if (ok) onSaved();
        else details.reload();
        return ok;
      }} />
    </ReadMore>
  );
}

// Notes: a project's own (projectId), or every note on the Notes page (no
// projectId), where each shows its project too. A note shows its title,
// when it was last updated, its project and tags; tap one to see its
// details (with when it was created and last updated), edit or delete it.
// Tags (and, on the Notes page, the project) filter the list.
// Shows nothing if the notes can't be loaded.
export default function ProjectNotes({ projectId = null, focusId = null }) {
  const onPage = !projectId;
  const { data, loading, reload, setData } = useLoader(() => projectNotes.load(projectId), `notes:${projectId ?? "all"}`);
  const projects = useLoader(loadProjects, "projects");
  const [open, setOpen] = useState(focusId);
  const focusRef = useRef(null);
  useEffect(() => {
    if (focusId && !loading) focusRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [focusId, loading]);
  const [editing, setEditing] = useState(null);
  const [adding, setAdding] = useState(false);
  const [tagFilter, setTagFilter] = useState([]);
  const [projectFilter, setProjectFilter] = useState(""); // "", "none" or a project id

  const all = data ?? [];
  const tagList = tagCounts(all);
  const activeTags = tagFilter.filter((t) => tagList.some((x) => x.tag === t));
  const toggleTag = (tag) => setTagFilter((sel) => (sel.includes(tag) ? sel.filter((t) => t !== tag) : [...sel, tag]));
  const noteProjects = onPage ? [...new Map(all.filter((n) => n.project).map((n) => [n.project.id, n.project])).values()] : [];
  const byProject = (n) => !projectFilter || (projectFilter === "none" ? !n.project_id : n.project_id === projectFilter);
  const filtering = activeTags.length > 0 || Boolean(projectFilter);
  const shown = all.filter((n) => hasTags(n, activeTags) && byProject(n));

  // Pinned notes first. Within each group: the dragged order, then notes
  // never dragged, newest change first.
  const newestFirst = (a, b) => b.updated_at.localeCompare(a.updated_at);
  const pinned = shown.filter((n) => n.pinned).sort(bySortOrder(newestFirst, true));
  const others = shown.filter((n) => !n.pinned).sort(bySortOrder(newestFirst, true));

  const reorder = (group) => async (ids) => {
    setData((list) => list.map((n) => (ids.includes(n.id) ? { ...n, sort_order: ids.indexOf(n.id) } : n)));
    if (!(await setSortOrders("project_notes", ids, group))) reload();
  };
  const { listRef: pinnedRef, start: pinnedStart, keyDown: pinnedKey } = useSortable(pinned.map((n) => n.id), reorder(pinned));
  const { listRef: othersRef, start: othersStart, keyDown: othersKey } = useSortable(others.map((n) => n.id), reorder(others));

  // A newly pinned note goes to the top of the pinned ones; an unpinned one
  // to the top of the rest.
  const togglePin = async (n) => {
    const target = n.pinned ? others : pinned;
    const top = Math.min(0, ...target.map((x) => x.sort_order ?? 0)) - 1;
    setData((list) => list.map((x) => (x.id === n.id ? { ...x, pinned: !n.pinned, sort_order: top } : x)));
    if (!(await projectNotes.pin(n.id, !n.pinned, top))) reload();
  };

  if (!loading && data === null) return null;

  const formProps = { projects: projects.data ?? null, tagSuggestions: tagList.map((x) => x.tag) };

  const renderNote = (n, dragStart, dragKey, draggable) => {
    const isOpen = open === n.id;
    const edited = n.updated_at !== n.created_at;
    return (
      <li key={n.id} ref={n.id === focusId ? focusRef : undefined} className={`pnote ${isOpen ? "open" : ""} ${n.pinned ? "pinned" : ""} ${n.id === focusId ? "focused" : ""}`}>
        {editing === n.id ? (
          <EditNote note={n} {...formProps} onCancel={() => setEditing(null)}
            onSaved={() => { setEditing(null); reload(); }} />
        ) : (
          <>
            <div className="pnote-row">
              {draggable && <DragHandle start={dragStart} keyDown={dragKey} id={n.id} label={n.title} />}
              <div className="pnote-main">
                <button type="button" className="pnote-head" aria-expanded={isOpen}
                  onClick={() => setOpen(isOpen ? null : n.id)}>
                  <span className="pnote-title"><Markdown text={n.title} inline noLinks /></span>
                </button>
                <div className="pnote-meta">
                  <span className="pnote-date">{updatedText(n.updated_at)}</span>
                  {onPage && n.project && <ProjectTag project={n.project} />}
                  {(n.tags ?? []).map((t) => (
                    <button key={t} type="button" className={`todo-tag ${activeTags.includes(t) ? "hit" : ""}`}
                      aria-pressed={activeTags.includes(t)} title={`Show notes tagged #${t}`} onClick={() => toggleTag(t)}>
                      #{t}
                    </button>
                  ))}
                </div>
              </div>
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
                <NoteDetails note={n} onSaved={reload} />
                <div className="pnote-actions">
                  <p className="pnote-stamps">
                    Created {stampText(n.created_at)}
                    {edited && <> · Last updated {stampText(n.updated_at)}</>}
                  </p>
                  <button type="button" className="btn btn-ghost btn-sm danger" onClick={async () => {
                    if (await projectNotes.remove(n.id)) reload();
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

  const showFilters = tagList.length > 0 || noteProjects.length > 0;

  return (
    <section className="card project-notes">
      <div className="panel-head">
        <h2>{onPage ? "All notes" : "Notes"} {all.length > 0 && <span className="count">{filtering ? `${shown.length}/${all.length}` : all.length}</span>}</h2>
        {!adding && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAdding(true)}>
            <Icon name="plus" size={16} /> Add note
          </button>
        )}
      </div>

      {adding && (
        <NoteForm initial={{ project_id: projectId ?? "" }} {...formProps} submitLabel="Add note" onCancel={() => setAdding(false)}
          onSubmit={async (v) => {
            const ok = await projectNotes.add(v);
            if (ok) { setAdding(false); reload(); }
            return ok;
          }} />
      )}

      {showFilters && (
        <div className="note-filters" role="group" aria-label="Filter notes">
          {noteProjects.length > 0 && (
            <label className="note-project">
              <Icon name="folder" size={15} />
              <select value={projectFilter} aria-label="Show notes from" onChange={(e) => setProjectFilter(e.target.value)}>
                <option value="">All projects</option>
                <option value="none">No project</option>
                {noteProjects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </label>
          )}
          {tagList.map(({ tag, count }) => (
            <button key={tag} type="button" className={`tag-chip ${activeTags.includes(tag) ? "on" : ""}`}
              aria-pressed={activeTags.includes(tag)} onClick={() => toggleTag(tag)}>
              #{tag} <span className="tag-count">{count}</span>
            </button>
          ))}
          {filtering && (
            <button type="button" className="link-btn" onClick={() => { setTagFilter([]); setProjectFilter(""); }}>Clear</button>
          )}
        </div>
      )}

      {loading ? null : all.length === 0 ? (
        !adding && <p className="muted small">No notes yet.</p>
      ) : shown.length === 0 ? (
        <p className="muted small">No notes match this filter.</p>
      ) : (
        <>
          {pinned.length > 0 && <ul className="note-list pinned-notes" ref={pinnedRef}>{pinned.map((n) => renderNote(n, pinnedStart, pinnedKey, !filtering && pinned.length > 1))}</ul>}
          {others.length > 0 && <ul className="note-list" ref={othersRef}>{others.map((n) => renderNote(n, othersStart, othersKey, !filtering && others.length > 1))}</ul>}
        </>
      )}
    </section>
  );
}
