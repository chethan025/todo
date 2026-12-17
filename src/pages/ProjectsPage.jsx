import { useRef, useState } from "react";
import useLoader from "../hooks/useLoader";
import MarkdownField from "../ui/MarkdownField";
import { tagCounts, hasTags } from "../lib/tags";
import {
  loadProjects, addProject, updateProject, deleteProject,
  loadProjectTasks, addScheduled, updateTask, setScheduledDone, deleteScheduled,
  withDone, noteCount, taskChecklist, setSortOrders, setTaskStatus, bySortOrder,
} from "../lib/api";
import TaskPanel from "../ui/TaskPanel";
import ProjectNotes from "../ui/ProjectNotes";
import TaskItem from "../ui/TaskItem";
import StatusPicker from "../ui/StatusPicker";
import TaskForm from "../ui/TaskForm";
import { DueBadge } from "../ui/TaskBits";
import { taskDateText as dateText, completedText } from "../lib/date";
import Progress from "../ui/Progress";
import Empty from "../ui/Empty";
import Skeleton from "../ui/Skeleton";
import Icon from "../ui/Icon";
import useSortable from "../hooks/useSortable";
import DragHandle from "../ui/DragHandle";
import Markdown from "../ui/Markdown";

const go = (hash) => { window.location.hash = hash; };

function ProjectForm({ initial, submitLabel, onSubmit, onCancel }) {
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [saving, setSaving] = useState(false);
  return (
    <form
      className="form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!name.trim() || saving) return;
        setSaving(true);
        await onSubmit({ name: name.trim(), description: description.trim() || null });
        setSaving(false);
      }}
    >
      <label className="field">Name
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Website relaunch" autoFocus />
      </label>
      <div className="field">Description
        <MarkdownField rows={3} tall value={description} onChange={setDescription} placeholder="What is this project about? (optional)" ariaLabel="Description" />
      </div>
      <div className="actions">
        {onCancel && <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>}
        <button className="btn btn-primary" disabled={!name.trim() || saving}>{submitLabel}</button>
      </div>
    </form>
  );
}

function StarButton({ starred, onClick }) {
  return (
    <button
      type="button"
      className={`icon-btn star ${starred ? "on" : ""}`}
      aria-pressed={starred}
      aria-label={starred ? "Unstar project" : "Star project (pins it to the dashboard)"}
      title={starred ? "Starred: shown on the dashboard" : "Star: show on the dashboard"}
      onClick={onClick}
    >
      <Icon name="star" size={18} filled={starred} />
    </button>
  );
}

function ProjectView({ project, onChanged, focus }) {
  const tasks = useLoader(() => loadProjectTasks(project.id), `project-tasks:${project.id}`);
  const [editing, setEditing] = useState(false);
  const [showDone, setShowDone] = useState(null); // null: closed, unless opening a completed item

  const all = tasks.data ?? [];
  // Tag filter: only todos with every selected tag are shown.
  const tagList = tagCounts(all);
  const [tagFilter, setTagFilter] = useState([]);
  const [showFilter, setShowFilter] = useState(false);
  const activeTags = tagFilter.filter((t) => tagList.some((x) => x.tag === t));
  // Status filter: "all", "open" (not completed) or "done" (completed only).
  const [status, setStatus] = useState("all");
  const filterCount = activeTags.length + (status === "all" ? 0 : 1);
  const filtering = activeTags.length > 0;
  const toggleTag = (tag) => setTagFilter((sel) => (sel.includes(tag) ? sel.filter((t) => t !== tag) : [...sel, tag]));
  const shown = filtering ? all.filter((t) => hasTags(t, activeTags)) : all;
  const openAll = shown.filter((t) => !t.completed);
  // Todos with a due date stay fixed at the top, soonest first (overdue,
  // today, tomorrow…). The rest are in the order you drag them into.
  const dueOpen = openAll.filter((t) => t.due_date)
    .sort((a, b) => a.due_date.localeCompare(b.due_date) || a.created_at.localeCompare(b.created_at));
  const freeOpen = openAll.filter((t) => !t.due_date)
    .sort(bySortOrder((a, b) => a.created_at.localeCompare(b.created_at)));
  const open = [...dueOpen, ...freeOpen];
  const { listRef: freeListRef, start: dragStart, keyDown: dragKey } = useSortable(freeOpen.map((t) => t.id), async (ids) => {
    tasks.setData((list) => list.map((t) => (ids.includes(t.id) ? { ...t, sort_order: ids.indexOf(t.id) } : t)));
    if (!(await setSortOrders("scheduled_tasks", ids, freeOpen))) tasks.reload();
  });
  const done = shown.filter((t) => t.completed);
  // A completed todo opened from search shows the completed list.
  const showDoneNow = status === "done" || (status === "all" && (showDone ?? done.some((t) => t.id === focus)));
  const refresh = () => { tasks.reload(); onChanged(); };

  const toggle = async (task, d) => {
    tasks.setData((list) => list.map((t) => (t.id === task.id ? withDone(t, d) : t)));
    if (await setScheduledDone(task.id, d)) onChanged();
    else tasks.reload();
  };

  const changeStatus = async (task, status) => {
    tasks.setData((list) => list.map((t) => (t.id === task.id ? { ...t, status } : t)));
    if (!(await setTaskStatus(task.id, status))) tasks.reload();
  };

  const row = (t, draggable = false) => (
    <TaskItem key={t.id} title={t.title} done={t.completed}
      handle={draggable && <DragHandle start={dragStart} keyDown={dragKey} id={t.id} label={t.title} />}
      completed={completedText(t.completed_at)}
      status={t.status && <StatusPicker compact value={t.status} onChange={(s) => changeStatus(t, s)} />}
      checklist={taskChecklist(t)}
      tags={t.tags} onTagClick={(tag) => { if (!activeTags.includes(tag)) toggleTag(tag); setShowFilter(true); }}
      meta={[dateText(t), noteCount(t) && `${noteCount(t)} note${noteCount(t) === 1 ? "" : "s"}`, t.note_preview].filter(Boolean).join(" · ") || null}
      badge={!t.completed && <DueBadge task={t} />}
      onToggle={(d) => toggle(t, d)} focused={focus === t.id}>
      <TaskPanel task={t} tagSuggestions={tagList.map((x) => x.tag)}
        onSave={async (v) => {
          const ok = await updateTask(t.id, { ...v, project_id: project.id });
          if (ok) tasks.reload();
          return ok;
        }}
        onDelete={async () => { if (await deleteScheduled(t.id)) refresh(); }}
        onNotesChanged={tasks.reload} onStatusChange={(s) => changeStatus(t, s)} />
    </TaskItem>
  );

  return (
    <div className="project-view">
      <div className="project-main stack">
        <section className="card project-head">
          <a className="back-link" href="#/projects"><Icon name="left" size={16} /> Projects</a>
          {editing ? (
            <ProjectForm initial={project} submitLabel="Save" onCancel={() => setEditing(false)}
              onSubmit={async (fields) => {
                if (await updateProject(project.id, fields)) { setEditing(false); onChanged(); }
              }} />
          ) : (
            <>
              <div className="project-title">
                <span className="folder-icon"><Icon name="folder" size={22} /></span>
                <h1><Markdown text={project.name} inline /></h1>
                <div className="project-actions">
                  <StarButton starred={project.starred} onClick={async () => {
                    if (await updateProject(project.id, { starred: !project.starred })) onChanged();
                  }} />
                  <button type="button" className="icon-btn" aria-label="Edit project" title="Edit" onClick={() => setEditing(true)}>
                    <Icon name="edit" size={18} />
                  </button>
                  <button type="button" className="icon-btn danger" aria-label="Delete project" title="Delete" onClick={async () => {
                    if (await deleteProject(project.id)) { onChanged(); go("#/projects"); }
                  }}>
                    <Icon name="trash" size={18} />
                  </button>
                </div>
              </div>
              {project.description
                ? <Markdown text={project.description} className="project-desc" onChange={async (next) => {
                  const ok = await updateProject(project.id, { description: next });
                  if (ok) onChanged();
                  return ok;
                }} />
                : <p className="muted">No description. <button type="button" className="link-btn" onClick={() => setEditing(true)}>Add one</button></p>}
              <div className="project-progress">
                <span><strong>{done.length}</strong> of {all.length} done</span>
                <Progress value={done.length} max={all.length} />
              </div>
            </>
          )}
        </section>

        <section className="card">
          <div className="panel-head">
            <h2>{status === "done" ? "Completed" : "Todos"} <span className="count">{status === "done" ? done.length : open.length}</span></h2>
            <button type="button" className={`btn btn-ghost btn-sm filter-btn ${filterCount > 0 ? "on" : ""}`}
              aria-expanded={showFilter} onClick={() => setShowFilter((s) => !s)}>
              <Icon name="filter" size={15} /> Filter{filterCount > 0 && <span className="count">{filterCount}</span>}
            </button>
          </div>
          {showFilter && (
            <div className="tag-filter" role="group" aria-label="Filter todos">
              <div className="status-filter" role="radiogroup" aria-label="Show">
                {[["all", "All"], ["open", "Uncompleted"], ["done", "Completed"]].map(([value, label]) => (
                  <button key={value} type="button" role="radio" aria-checked={status === value}
                    className={`tag-chip status-chip ${status === value ? "on" : ""}`} onClick={() => setStatus(value)}>
                    {label} <span className="tag-count">{value === "all" ? shown.length : value === "open" ? openAll.length : done.length}</span>
                  </button>
                ))}
              </div>
              {tagList.length === 0 ? (
                <p className="muted small">No tags yet. Add tags to a todo to filter by them.</p>
              ) : (
                <>
                  <div className="tag-filter-list">
                    {tagList.map(({ tag, count }) => (
                      <button key={tag} type="button" className={`tag-chip ${activeTags.includes(tag) ? "on" : ""}`}
                        aria-pressed={activeTags.includes(tag)} onClick={() => toggleTag(tag)}>
                        #{tag} <span className="tag-count">{count}</span>
                      </button>
                    ))}
                  </div>
                  <p className="muted small tag-filter-hint">
                    {filtering ? <>Showing todos tagged {activeTags.map((t) => `#${t}`).join(" + ")}. <button type="button" className="link-btn" onClick={() => setTagFilter([])}>Clear</button></>
                      : "Pick tags to show only the todos that have them."}
                  </p>
                </>
              )}
            </div>
          )}
          {status === "done" ? null : tasks.loading ? <Skeleton rows={3} /> : open.length === 0 ? (
            <Empty icon={filtering ? "filter" : "folder"}>{filtering ? "No open todos with these tags." : all.length ? "All done here." : "No todos yet. Add the first one."}</Empty>
          ) : (
            <>
              {dueOpen.length > 0 && <ul className="list">{dueOpen.map((t) => row(t))}</ul>}
              {freeOpen.length > 0 && (
                <ul className={`list sortable ${dueOpen.length ? "after-due" : ""}`} ref={freeListRef}>
                  {freeOpen.map((t) => row(t, !filtering && freeOpen.length > 1))}
                </ul>
              )}
            </>
          )}
          {status === "done" && !tasks.loading && done.length === 0 && (
            <Empty icon="check">{filtering ? "No completed todos with these tags." : "Nothing completed yet."}</Empty>
          )}
          {status !== "open" && done.length > 0 && (
            <>
              {status === "all" && (
                <button type="button" className="btn btn-ghost btn-sm toggle-done" onClick={() => setShowDone(!showDoneNow)}>
                  {showDoneNow ? "Hide" : "Show"} completed ({done.length})
                </button>
              )}
              {showDoneNow && <ul className="list">{done.map((t) => row(t))}</ul>}
            </>
          )}
        </section>
      </div>

      <div className="side stack project-side">
        <ProjectNotes projectId={project.id} focusId={focus?.startsWith("note-") ? focus.slice(5) : null} />
        <section className="card">
          <h2>New todo</h2>
          <TaskForm submitLabel="Add todo" tagSuggestions={tagList.map((x) => x.tag)} onSubmit={async (v) => {
            const ok = await addScheduled({ ...v, project_id: project.id });
            if (ok) refresh();
            return ok;
          }} />
        </section>
      </div>
    </div>
  );
}

const toast = (text) => window.dispatchEvent(new CustomEvent("app:toast", { detail: text }));

// Long-pressing "New project" shows or hides the Hidden group;
// a normal tap still opens the new-project form.
function useLongPress(onLongPress, ms = 600) {
  const timer = useRef(null);
  const fired = useRef(false);
  const cancel = () => clearTimeout(timer.current);
  return {
    onPointerDown: () => {
      fired.current = false;
      cancel();
      timer.current = setTimeout(() => {
        fired.current = true;
        navigator.vibrate?.(15);
        onLongPress();
      }, ms);
    },
    onPointerUp: cancel,
    onPointerLeave: cancel,
    onPointerCancel: cancel,
    onContextMenu: (e) => e.preventDefault(),
    onClick: (e) => {
      if (fired.current) {
        e.preventDefault();
        fired.current = false;
      }
    },
  };
}

export default function ProjectsPage({ param, focus }) {
  const projects = useLoader(loadProjects, "projects");
  const [showHidden, setShowHidden] = useState(false);
  const longPress = useLongPress(() => setShowHidden((s) => !s));
  const list = projects.data ?? [];
  const visible = list.filter((p) => !p.hidden);
  const hidden = list.filter((p) => p.hidden);
  const creating = param === "new";
  // With no project in the URL, desktop shows the first one; phones show the list.
  const selected = creating ? null : param ? list.find((p) => p.id === param) : visible[0];
  const starred = visible.filter((p) => p.starred);
  const others = visible.filter((p) => !p.starred);

  const setHidden = async (p, value) => {
    projects.setData((all) => all.map((x) => (x.id === p.id ? { ...x, hidden: value } : x)));
    if (!(await updateProject(p.id, { hidden: value }))) return projects.reload();
    if (value) {
      if (!showHidden) toast(`"${p.name}" hidden. Long-press New project to see hidden projects.`);
      if (selected?.id === p.id && !showHidden) go("#/projects");
    }
  };

  const link = (p) => (
    <li key={p.id} className="project-item">
      <a href={`#/projects/${p.id}`} className={`project-link ${selected?.id === p.id ? "active" : ""}`}
        aria-current={selected?.id === p.id ? "page" : undefined}>
        <Icon name={p.hidden ? "eyeOff" : p.starred ? "star" : "folder"} size={18} filled={p.starred && !p.hidden}
          className={p.starred && !p.hidden ? "star-icon" : ""} />
        <span className="project-name"><Markdown text={p.name} inline noLinks /></span>
        {p.total - p.done > 0 && <span className="count">{p.total - p.done}</span>}
      </a>
      <button type="button" className="hide-btn" onClick={() => setHidden(p, !p.hidden)}
        aria-label={p.hidden ? `Show ${p.name}` : `Hide ${p.name}`} title={p.hidden ? "Unhide" : "Hide"}>
        <Icon name={p.hidden ? "eye" : "eyeOff"} size={15} />
      </button>
    </li>
  );

  return (
    <div className="page">
      <div className={`projects ${param ? "has-param" : ""}`}>
        <aside className="card sidebar" aria-label="Projects">
          <a href="#/projects/new" className={`new-project ${creating ? "active" : ""}`} {...longPress}>
            <Icon name="plus" size={18} /> New project
          </a>
          {projects.loading ? <Skeleton rows={4} /> : (
            <>
              {starred.length > 0 && (
                <div className="side-group">
                  <h3 className="group-title">Starred</h3>
                  <ul className="project-list">{starred.map(link)}</ul>
                </div>
              )}
              {others.length > 0 && (
                <div className="side-group">
                  <h3 className="group-title">{starred.length ? "Other projects" : "Projects"}</h3>
                  <ul className="project-list">{others.map(link)}</ul>
                </div>
              )}
              {visible.length === 0 && <p className="muted side-hint">{hidden.length ? "All projects are hidden." : "No projects yet."}</p>}
              {showHidden && (
                <div className="side-group hidden-group">
                  <h3 className="group-title">
                    <Icon name="eyeOff" size={13} /> Hidden
                    <button type="button" className="link-btn" onClick={() => setShowHidden(false)}>Close</button>
                  </h3>
                  {hidden.length ? <ul className="project-list">{hidden.map(link)}</ul>
                    : <p className="muted side-hint">No hidden projects.</p>}
                </div>
              )}
            </>
          )}
        </aside>

        <div className="project-pane">
          {creating ? (
            <section className="card">
              <a className="back-link" href="#/projects"><Icon name="left" size={16} /> Projects</a>
              <h1 className="pane-title">New project</h1>
              <ProjectForm submitLabel="Create project" onCancel={() => go("#/projects")}
                onSubmit={async (fields) => {
                  const p = await addProject(fields);
                  if (p) { projects.reload(); go(`#/projects/${p.id}`); }
                }} />
            </section>
          ) : selected ? (
            <ProjectView key={selected.id} project={selected} onChanged={projects.reload} focus={focus} />
          ) : projects.loading ? (
            <section className="card"><Skeleton rows={4} /></section>
          ) : (
            <section className="card">
              <Empty icon="folder">
                {param ? "This project doesn't exist any more." : "Group todos into projects."}{" "}
                <a className="link" href="#/projects/new">Create a project</a>
              </Empty>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
