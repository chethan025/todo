import { useRef, useState } from "react";
import useLoader from "../hooks/useLoader";
import MarkdownField from "../ui/MarkdownField";
import { tagCounts, hasTags } from "../lib/tags";
import {
  loadProjects, addProject, updateProject, deleteProject,
  loadProjectTasks, addScheduled, setScheduledDone, deleteScheduled,
  withDone, withStatus, setSortOrders, setTaskStatus, bySortOrder, byStartDate,
} from "../lib/api";
import { localDate } from "../lib/date";
import { PROJECT_COLORS, PROJECT_ICONS, projectColor } from "../lib/projectStyle";
import ProjectIcon from "../ui/ProjectIcon";
import ProjectNotes from "../ui/ProjectNotes";
import TaskRow from "../ui/TaskRow";
import TaskForm from "../ui/TaskForm";
import TaskEditor from "../ui/TaskEditor";
import Board from "../ui/Board";
import Modal from "../ui/Modal";
import QuickAdd, { Fab } from "../ui/QuickAdd";
import Progress from "../ui/Progress";
import Empty, { Examples } from "../ui/Empty";
import Skeleton from "../ui/Skeleton";
import Icon from "../ui/Icon";
import Level, { TodayLevel } from "../ui/brim/Level";
import useSortable from "../hooks/useSortable";
import DragHandle from "../ui/DragHandle";
import Markdown from "../ui/Markdown";
import ReadMore from "../ui/ReadMore";
import Segmented from "../ui/Segmented";
import useLook from "../lib/look";

const go = (hash) => { window.location.hash = hash; };

const remember = (key, fallback) => {
  try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
};
const keep = (key, value) => {
  try { localStorage.setItem(key, value); } catch { /* private mode */ }
};

// New or existing project: name, description, colour and icon; when
// editing, also Hide and Delete. While editing, the heading keeps the
// project's name in view.
function ProjectForm({ initial, submitLabel, onSubmit, onCancel, onHide, onDelete }) {
  const [f, setF] = useState({
    name: initial?.name ?? "",
    description: initial?.description ?? "",
    color: initial?.color ?? "indigo",
    icon: initial?.icon ?? "folder",
  });
  const [saving, setSaving] = useState(false);
  const valid = Boolean(f.name.trim());
  return (
    <form
      className="form project-form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!valid || saving) return;
        setSaving(true);
        await onSubmit({ ...f, name: f.name.trim(), description: f.description.trim() || null });
        setSaving(false);
      }}
    >
      <label className="field">Name
        <input value={f.name} onChange={(e) => setF((s) => ({ ...s, name: e.target.value }))} placeholder="e.g. Website relaunch" autoFocus />
      </label>
      <div className="field">
        <span>Colour</span>
        <div className="swatches" role="radiogroup" aria-label="Colour">
          {PROJECT_COLORS.map((c) => (
            <button key={c.value} type="button" role="radio" aria-checked={f.color === c.value} aria-label={c.label} title={c.label}
              className={`swatch ${f.color === c.value ? "on" : ""}`} style={{ "--pc": c.hex }}
              onClick={() => setF((s) => ({ ...s, color: c.value }))}>
              {f.color === c.value && <Icon name="check" size={14} />}
            </button>
          ))}
        </div>
      </div>
      <div className="field">
        <span>Icon</span>
        <div className="icon-choices" role="radiogroup" aria-label="Icon">
          {PROJECT_ICONS.map((name) => (
            <button key={name} type="button" role="radio" aria-checked={f.icon === name} aria-label={name} title={name}
              className={`icon-choice ${f.icon === name ? "on" : ""}`} style={{ "--pc": projectColor(f) }}
              onClick={() => setF((s) => ({ ...s, icon: name }))}>
              <Icon name={name} size={18} />
            </button>
          ))}
        </div>
      </div>
      <div className="field"><span>Description <span className="optional">optional</span></span>
        <MarkdownField rows={3} tall value={f.description} onChange={(description) => setF((s) => ({ ...s, description }))} placeholder="What is this project about?" ariaLabel="Description" />
      </div>
      {onHide && (
        <label className="check-field">
          <input type="checkbox" checked={Boolean(initial.hidden)} onChange={(e) => onHide(e.target.checked)} />
          <span>
            Hide this project
            <span className="muted small">Its todos are left out of the dashboard, Scheduled and search.</span>
          </span>
        </label>
      )}
      <div className="form-foot">
        {!valid && <p className="form-hint">Add a name to save.</p>}
        <div className="actions">
          {onDelete && (
            <button type="button" className="btn btn-danger-solid actions-start" onClick={onDelete}>
              <Icon name="trash" size={16} /> Delete project
            </button>
          )}
          {onCancel && <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>}
          <button className="btn btn-primary" disabled={!valid || saving}>{submitLabel}</button>
        </div>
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

const VIEWS = [["list", "rows", "List"], ["board", "board", "Board"], ["notes", "note", "Notes"]];

function ProjectView({ project, onChanged, focus, onHide, sidebarOpen, onToggleSidebar, showFab }) {
  const today = localDate();
  const tasks = useLoader(() => loadProjectTasks(project.id), `project-tasks:${project.id}`);
  const [editing, setEditing] = useState(false);
  const glass = useLook() === "glass";
  const [view, setViewState] = useState(() => (focus?.startsWith("note-") ? "notes" : remember("project-view", "list")));
  const setView = (v) => { setViewState(v); keep("project-view", v); };
  const [showDone, setShowDone] = useState(null); // null: closed, unless opening a completed item
  const [openId, setOpenId] = useState(focus && !focus.startsWith("note-") ? focus : null);
  const [creating, setCreating] = useState(null);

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
  // Dated todos (a start or due date) stay fixed at the top, in order of
  // their start date. The rest are in the order you drag them into.
  const dueOpen = openAll.filter((t) => t.date || t.due_date).sort(byStartDate);
  const freeOpen = openAll.filter((t) => !t.date && !t.due_date)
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
  const opened = openId && all.find((t) => t.id === openId);

  const toggle = async (task, d) => {
    tasks.setData((list) => list.map((t) => (t.id === task.id ? withDone(t, d) : t)));
    if (await setScheduledDone(task, d)) onChanged();
    else tasks.reload();
  };

  const changeStatus = async (task, s) => {
    tasks.setData((list) => list.map((t) => (t.id === task.id ? withStatus(t, s) : t)));
    if (await setTaskStatus(task, s)) onChanged();
    else tasks.reload();
  };

  const add = async (v) => {
    const ok = await addScheduled({ ...v, project_id: project.id });
    if (ok) refresh();
    return ok;
  };

  const row = (t, draggable = false) => (
    <TaskRow key={t.id} task={t} today={today} focused={focus === t.id}
      handle={draggable && <DragHandle start={dragStart} keyDown={dragKey} id={t.id} label={t.title} />}
      onToggle={(d) => toggle(t, d)} onStatus={(s) => changeStatus(t, s)} onOpen={() => setOpenId(t.id)} />
  );

  return (
    <div className="project-view">
      <section className="card project-head" style={{ "--pc": projectColor(project) }}>
        {!editing && tasks.data && <Level left={all.filter((t) => !t.completed).length} total={all.length} />}
        <a className="back-link" href="#/projects"><Icon name="left" size={16} /> Projects</a>
        {editing ? (
          <>
            <h1 className="edit-heading"><span className="muted">Editing</span> <Markdown text={project.name} inline /></h1>
            <ProjectForm initial={project} submitLabel="Save" onCancel={() => setEditing(false)}
              onHide={(value) => onHide(project, value)}
              onDelete={async () => { if (await deleteProject(project.id)) { onChanged(); go("#/projects"); } }}
              onSubmit={async (fields) => {
                if (await updateProject(project.id, fields)) { setEditing(false); onChanged(); }
              }} />
          </>
        ) : (
          <>
            <div className="project-title">
              <button type="button" className="icon-btn sidebar-toggle" onClick={onToggleSidebar}
                aria-label={sidebarOpen ? "Hide the project list" : "Show the project list"} aria-pressed={sidebarOpen}
                title={sidebarOpen ? "Hide project list" : "Show project list"}>
                <Icon name="sidebar" size={18} />
              </button>
              <ProjectIcon project={project} size={22} />
              <h1><Markdown text={project.name} inline /></h1>
              <div className="project-actions">
                <StarButton starred={project.starred} onClick={async () => {
                  if (await updateProject(project.id, { starred: !project.starred })) onChanged();
                }} />
                <button type="button" className="icon-btn" aria-label="Edit project" title="Edit project" onClick={() => setEditing(true)}>
                  <Icon name="edit" size={18} />
                </button>
              </div>
            </div>
            {project.hidden && <p className="muted small"><Icon name="eyeOff" size={13} /> Hidden project</p>}
            {project.description
              ? (
                <ReadMore>
                  <Markdown text={project.description} className="project-desc" onChange={async (next) => {
                    const ok = await updateProject(project.id, { description: next });
                    if (ok) onChanged();
                    return ok;
                  }} />
                </ReadMore>
              )
              : <p className="muted">No description. <button type="button" className="link-btn" onClick={() => setEditing(true)}>Add one</button></p>}
            <div className="project-progress">
              <span><strong>{done.length}</strong> of {all.length} done</span>
              <Progress value={done.length} max={all.length} />
            </div>
          </>
        )}
      </section>

      {glass ? (
        <Segmented label="View" value={view} onChange={setView}
          options={VIEWS.map(([value, icon, label]) => ({ value, icon, label }))} />
      ) : <div className="view-tabs" role="tablist" aria-label="View">
        {VIEWS.map(([value, icon, label]) => (
          <button key={value} type="button" role="tab" aria-selected={view === value}
            className={`view-tab ${view === value ? "on" : ""}`} onClick={() => setView(value)}>
            <Icon name={icon} size={16} /> {label}
          </button>
        ))}
      </div>}

      {view === "notes" ? (
        <ProjectNotes projectId={project.id} focusId={focus?.startsWith("note-") ? focus.slice(5) : null} />
      ) : (
        <section className="card">
          <QuickAdd placeholder="Add a todo…" label="New todo" onAdd={(title) => add({ title })}
            onDetails={(title) => setCreating({ title })} />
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
                <p className="muted small">No tags yet. Add tags to a todo (open it) to filter by them.</p>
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

          {view === "board" ? (
            tasks.loading ? <Skeleton rows={3} /> : (
              <Board tasks={status === "done" ? done : status === "open" ? openAll : shown} today={today}
                onStatus={changeStatus} onToggle={toggle} onOpen={(t) => setOpenId(t.id)} />
            )
          ) : (
            <>
              {status === "done" ? null : tasks.loading ? <Skeleton rows={3} /> : open.length === 0 ? (
                <Empty icon={filtering ? "filter" : "folder"}>
                  {filtering ? "No open todos with these tags." : all.length ? "All done here." : "No todos yet."}
                  {!filtering && !all.length && <Examples items={["Write a brief", "List the next steps"]} onPick={(title) => add({ title })} />}
                </Empty>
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
            </>
          )}
        </section>
      )}

      {showFab && view !== "notes" && <Fab label="New todo" onClick={() => setCreating({})} />}

      {creating && (
        <Modal title={<h2>New todo <span className="muted">in {project.name}</span></h2>} ariaLabel="New todo" onClose={() => setCreating(null)}>
          <TaskForm initial={creating} inProject submitLabel="Add todo" tagSuggestions={tagList.map((x) => x.tag)}
            onCancel={() => setCreating(null)} onSubmit={add} />
        </Modal>
      )}

      {opened && (
        <TaskEditor key={opened.id} task={{ ...opened, project }} tagSuggestions={tagList.map((x) => x.tag)}
          onClose={() => setOpenId(null)} onChanged={refresh} onToggle={toggle}
          onDelete={async () => { if (await deleteScheduled(opened.id)) refresh(); }} />
      )}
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
  const list = projects.data ?? [];
  const visible = list.filter((p) => !p.hidden);
  const hidden = list.filter((p) => p.hidden);
  const creating = param === "new";
  // With no project in the URL, desktop shows the first one; phones show the list.
  const selected = creating ? null : param ? list.find((p) => p.id === param) : visible[0];
  const starred = visible.filter((p) => p.starred);
  const others = visible.filter((p) => !p.starred);

  // The project list (desktop) can be folded away; it starts folded when
  // there's only one project to show.
  const [sidebar, setSidebar] = useState(() => remember("projects-sidebar", null));
  const sidebarOpen = sidebar ? sidebar === "open" : visible.length > 1 || creating;
  const toggleSidebar = () => {
    const next = sidebarOpen ? "closed" : "open";
    setSidebar(next);
    keep("projects-sidebar", next);
  };

  // Closing the Hidden group while a hidden project is open moves to the
  // first project that isn't hidden (or the list, if every one is).
  const closeHidden = () => {
    setShowHidden(false);
    if (selected?.hidden) go(visible[0] ? `#/projects/${visible[0].id}` : "#/projects");
  };
  const toggleHidden = () => (showHidden ? closeHidden() : setShowHidden(true));
  const longPress = useLongPress(toggleHidden);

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
        {p.hidden ? <span className="folder-icon sm"><Icon name="eyeOff" size={16} /></span> : <ProjectIcon project={p} size={16} />}
        <span className="project-name"><Markdown text={p.name} inline noLinks /></span>
        {p.starred && !p.hidden && <Icon name="star" size={13} filled className="star-icon" />}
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
      <div className={`projects ${param ? "has-param" : ""} ${sidebarOpen ? "" : "sidebar-closed"}`}>
        <aside className="card sidebar" aria-label="Projects">
          <TodayLevel />
          <div className="sidebar-head">
            <a href="#/projects/new" className={`new-project ${creating ? "active" : ""}`} {...longPress}>
              <Icon name="plus" size={18} /> New project
            </a>
          </div>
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
                    <button type="button" className="link-btn" onClick={closeHidden}>Close</button>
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
            <ProjectView key={selected.id} project={selected} onChanged={projects.reload} focus={focus}
              onHide={setHidden} sidebarOpen={sidebarOpen} onToggleSidebar={toggleSidebar} showFab={Boolean(param)} />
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
