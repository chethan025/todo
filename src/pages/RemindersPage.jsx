import { useState } from "react";
import useLoader from "../hooks/useLoader";
import { loadTodos, addTodo, setTodoDone, setTodoNote, deleteTodo, withDone } from "../lib/api";
import { completedText } from "../lib/date";
import TaskItem from "../ui/TaskItem";
import Empty from "../ui/Empty";
import Skeleton from "../ui/Skeleton";
import Icon from "../ui/Icon";
import Markdown from "../ui/Markdown";
import MarkdownField from "../ui/MarkdownField";

function Details({ task, onChanged }) {
  return (
    <div className="details">
      {task.note && <div className="detail-row"><Icon name="note" size={16} /><Markdown text={task.note} onChange={async (next) => {
        const ok = await setTodoNote(task.id, next);
        if (ok) onChanged();
        return ok;
      }} /></div>}
      <div className="actions">
        <button type="button" className="btn btn-danger" onClick={async () => {
          if (window.confirm(`Delete "${task.title}"?`) && (await deleteTodo(task.id))) onChanged();
        }}>
          <Icon name="trash" size={16} /> Delete
        </button>
      </div>
    </div>
  );
}

export default function RemindersPage({ param }) {
  const { data, loading, reload, setData } = useLoader(loadTodos, "todos");
  const [f, setF] = useState({ title: "", note: "" });
  const [showDone, setShowDone] = useState(null); // null: closed, unless opening a completed item
  const [saving, setSaving] = useState(false);

  const all = data ?? [];
  const open = all.filter((t) => !t.completed);
  const done = all.filter((t) => t.completed);
  const showDoneNow = showDone ?? done.some((t) => t.id === param);

  const toggle = async (task, d) => {
    setData((list) => list.map((t) => (t.id === task.id ? withDone(t, d) : t)));
    if (!(await setTodoDone(task.id, d))) reload();
  };

  const add = async (e) => {
    e.preventDefault();
    if (!f.title.trim() || saving) return;
    setSaving(true);
    const ok = await addTodo({ title: f.title.trim(), note: f.note.trim() });
    setSaving(false);
    if (ok) {
      setF({ title: "", note: "" });
      reload();
    }
  };

  const row = (t) => (
    <TaskItem key={t.id} title={t.title} done={t.completed} completed={completedText(t.completed_at)}
      meta={t.note} onToggle={(d) => toggle(t, d)} focused={param === t.id}>
      <Details task={t} onChanged={reload} />
    </TaskItem>
  );

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <p className="eyebrow">Anytime</p>
          <h1>Reminders</h1>
          <p className="muted">Things to do without a fixed date.</p>
        </div>
      </div>

      <div className="grid-main reminders">
        <section className="card">
          <h2>Open <span className="count">{open.length}</span></h2>
          {loading ? <Skeleton rows={4} /> : open.length === 0 ? (
            <Empty icon="bell">Nothing open. Nice.</Empty>
          ) : (
            <ul className="list">{open.map(row)}</ul>
          )}

          {done.length > 0 && (
            <>
              <button type="button" className="btn btn-ghost btn-sm toggle-done" onClick={() => setShowDone(!showDoneNow)}>
                {showDoneNow ? "Hide" : "Show"} completed ({done.length})
              </button>
              {showDoneNow && <ul className="list">{done.map(row)}</ul>}
            </>
          )}
        </section>

        <section className="card side">
          <h2>New reminder</h2>
          <form className="form" onSubmit={add}>
            <label className="field">Title<input value={f.title} onChange={(e) => setF((s) => ({ ...s, title: e.target.value }))} placeholder="e.g. Call the bank" /></label>
            <div className="field">Note<MarkdownField rows={2} value={f.note} onChange={(note) => setF((s) => ({ ...s, note }))} placeholder="Details (optional)" ariaLabel="Note" /></div>
            <button className="btn btn-primary btn-block" disabled={!f.title.trim() || saving}>
              <Icon name="plus" size={18} /> Add reminder
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
