import { useState } from "react";
import useLoader from "../hooks/useLoader";
import { loadDaily, addDaily, setDailyDone, updateDaily, deleteDaily } from "../lib/api";
import { formatTime, localDate } from "../lib/date";
import TaskItem from "../ui/TaskItem";
import Progress from "../ui/Progress";
import Empty from "../ui/Empty";
import Skeleton from "../ui/Skeleton";
import Icon from "../ui/Icon";
import PickerInput from "../ui/PickerInput";
import MarkdownField from "../ui/MarkdownField";

function RoutineEditor({ task, onSaved, onDeleted }) {
  const [f, setF] = useState({
    title: task.title,
    start: formatTime(task["start-time"]),
    end: formatTime(task["end-time"]),
    note: task.note ?? "",
    next_day_reminder: task.next_day_reminder ?? "",
  });
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));

  return (
    <form
      className="form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (f.title.trim() && (await updateDaily(task.id, { ...f, title: f.title.trim() }))) onSaved();
      }}
    >
      <label className="field">Title<input value={f.title} onChange={set("title")} /></label>
      <div className="row-2">
        <label className="field">Start<PickerInput type="time" value={f.start} onChange={set("start")} /></label>
        <label className="field">End<PickerInput type="time" value={f.end} onChange={set("end")} /></label>
      </div>
      <div className="field">Note<MarkdownField rows={2} value={f.note} onChange={(note) => setF((s) => ({ ...s, note }))} placeholder="How did it go?" ariaLabel="Note" /></div>
      <div className="field">For tomorrow<MarkdownField rows={2} value={f.next_day_reminder} onChange={(v) => setF((s) => ({ ...s, next_day_reminder: v }))} placeholder="Something to remember next time" ariaLabel="For tomorrow" /></div>
      <div className="actions">
        <button type="button" className="btn btn-danger" onClick={async () => {
          if (window.confirm(`Delete "${task.title}"?`) && (await deleteDaily(task.id))) onDeleted();
        }}>
          <Icon name="trash" size={16} /> Delete
        </button>
        <button className="btn btn-primary">Save</button>
      </div>
    </form>
  );
}

export default function DailyPage() {
  const today = localDate();
  const { data, loading, reload, setData } = useLoader(() => loadDaily(today), today);
  const [f, setF] = useState({ title: "", start: "", end: "" });
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const [saving, setSaving] = useState(false);

  const tasks = data ?? [];
  const done = tasks.filter((t) => t.completed).length;

  const toggle = async (task, d) => {
    setData((list) => list.map((t) => (t.id === task.id ? { ...t, completed: d } : t)));
    if (!(await setDailyDone(task.id, d, today))) reload();
  };

  const add = async (e) => {
    e.preventDefault();
    if (!f.title.trim() || saving) return;
    setSaving(true);
    const ok = await addDaily({ ...f, title: f.title.trim() });
    setSaving(false);
    if (ok) {
      setF({ title: "", start: "", end: "" });
      reload();
    }
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <p className="eyebrow">Every day</p>
          <h1>Daily routines</h1>
          <p className="muted">Ticks reset each day. Yesterday's results are saved to History.</p>
        </div>
        <div className="head-progress">
          <span><strong>{done}</strong> of {tasks.length} done</span>
          <Progress value={done} max={tasks.length} />
        </div>
      </div>

      <div className="grid-main">
        <section className="card">
          <h2>Today</h2>
          {loading ? <Skeleton rows={4} /> : tasks.length === 0 ? (
            <Empty icon="daily">No routines yet. Add your first one.</Empty>
          ) : (
            <ul className="list">
              {tasks.map((t) => {
                const time = [formatTime(t["start-time"]), formatTime(t["end-time"])].filter(Boolean).join(" – ");
                return (
                  <TaskItem key={t.id} title={t.title} done={t.completed}
                    meta={[time, t.note].filter(Boolean).join(" · ") || null}
                    onToggle={(d) => toggle(t, d)}>
                    <RoutineEditor task={t} onSaved={reload} onDeleted={reload} />
                  </TaskItem>
                );
              })}
            </ul>
          )}
        </section>

        <section className="card side">
          <h2>New routine</h2>
          <form className="form" onSubmit={add}>
            <label className="field">Title<input value={f.title} onChange={set("title")} placeholder="e.g. Morning walk" /></label>
            <div className="row-2">
              <label className="field">Start<PickerInput type="time" value={f.start} onChange={set("start")} /></label>
              <label className="field">End<PickerInput type="time" value={f.end} onChange={set("end")} /></label>
            </div>
            <button className="btn btn-primary btn-block" disabled={!f.title.trim() || saving}>
              <Icon name="plus" size={18} /> Add routine
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
