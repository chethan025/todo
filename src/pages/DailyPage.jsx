import { useState } from "react";
import useLoader from "../hooks/useLoader";
import { loadDaily, addDaily, setDailyDone, updateDaily, deleteDaily } from "../lib/api";
import { formatTime, localDate } from "../lib/date";
import useLook from "../lib/look";
import TaskItem from "../ui/TaskItem";
import Progress from "../ui/Progress";
import Modal from "../ui/Modal";
import QuickAdd, { Fab } from "../ui/QuickAdd";
import Empty, { Examples } from "../ui/Empty";
import Skeleton from "../ui/Skeleton";
import Icon from "../ui/Icon";
import Level from "../ui/brim/Level";
import PickerInput from "../ui/PickerInput";
import MarkdownField from "../ui/MarkdownField";

const EXAMPLES = ["Morning walk 7:00", "Read 20 min", "Drink water", "Stretch 21:30"];

// "Morning walk 7:00" → { title: "Morning walk", start: "07:00" }: a time
// at the end of a quick-added routine becomes its start time.
function parseRoutine(text) {
  const m = text.match(/^(.*?)\s+(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/i);
  if (!m || !m[1].trim() || (!m[3] && !m[4])) return { title: text, start: "", end: "" };
  let h = Number(m[2]);
  const min = m[3] ?? "00";
  if (m[4]?.toLowerCase() === "pm" && h < 12) h += 12;
  if (m[4]?.toLowerCase() === "am" && h === 12) h = 0;
  if (h > 23 || Number(min) > 59) return { title: text, start: "", end: "" };
  return { title: m[1].trim(), start: `${String(h).padStart(2, "0")}:${min}`, end: "" };
}

const timeText = (t) => [formatTime(t["start-time"]), formatTime(t["end-time"])].filter(Boolean).join(" – ");

// A routine's form: new (no task) or editing one. In a modal.
function RoutineForm({ task, onSaved, onDeleted, onCancel, initial }) {
  const [f, setF] = useState({
    title: task?.title ?? initial?.title ?? "",
    start: task ? formatTime(task["start-time"]) : initial?.start ?? "",
    end: task ? formatTime(task["end-time"]) : initial?.end ?? "",
    note: task?.note ?? "",
    next_day_reminder: task?.next_day_reminder ?? "",
  });
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const valid = Boolean(f.title.trim());

  return (
    <form
      className="form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!valid || saving) return;
        setSaving(true);
        const ok = task
          ? await updateDaily(task.id, { ...f, title: f.title.trim() })
          : await addDaily({ ...f, title: f.title.trim() });
        setSaving(false);
        if (ok) onSaved();
      }}
    >
      <label className="field">Title<input value={f.title} onChange={set("title")} placeholder="e.g. Morning walk" autoFocus /></label>
      <div className="row-2">
        <label className="field"><span>Start <span className="optional">optional</span></span><PickerInput type="time" value={f.start} onChange={set("start")} /></label>
        <label className="field"><span>End <span className="optional">optional</span></span><PickerInput type="time" value={f.end} onChange={set("end")} /></label>
      </div>
      {task && <div className="field">Note<MarkdownField rows={2} value={f.note} onChange={(note) => setF((s) => ({ ...s, note }))} placeholder="How did it go?" ariaLabel="Note" /></div>}
      {task && <div className="field">For tomorrow<MarkdownField rows={2} value={f.next_day_reminder} onChange={(v) => setF((s) => ({ ...s, next_day_reminder: v }))} placeholder="Something to remember next time" ariaLabel="For tomorrow" /></div>}
      <div className="form-foot">
        {!valid && <p className="form-hint">Add a title to save.</p>}
        <div className="actions">
          {task && (
            <button type="button" className="btn btn-danger-solid actions-start" onClick={async () => {
              onCancel();
              if (await deleteDaily(task.id)) onDeleted();
            }}>
              <Icon name="trash" size={16} /> Delete
            </button>
          )}
          <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>
          <button className="btn btn-primary" disabled={!valid || saving}>{task ? "Save" : <><Icon name="plus" size={18} /> Add routine</>}</button>
        </div>
      </div>
    </form>
  );
}

export default function DailyPage() {
  // Planner shows each routine's start time in the margin; Classic as "start – end".
  const planner = useLook() === "planner";
  const today = localDate();
  const { data, loading, reload, setData } = useLoader(() => loadDaily(today), `daily:${today}`);
  const [openId, setOpenId] = useState(null);
  const [creating, setCreating] = useState(null);

  const tasks = data ?? [];
  const done = tasks.filter((t) => t.completed).length;
  const opened = openId && tasks.find((t) => t.id === openId);

  const toggle = async (task, d) => {
    setData((list) => list.map((t) => (t.id === task.id ? { ...t, completed: d } : t)));
    if (!(await setDailyDone(task.id, d, today))) reload();
  };

  const quickAdd = async (text) => {
    const ok = await addDaily(parseRoutine(text));
    if (ok) reload();
    return ok;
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
        {data && <Level left={tasks.length - done} total={tasks.length} />}
      </div>

      <section className="card day-sheet">
        <QuickAdd placeholder="Add a routine… (e.g. Morning walk 7:00)" label="New routine"
          onAdd={quickAdd} onDetails={(text) => setCreating(parseRoutine(text))} />
        <h2>Today</h2>
        {loading ? <Skeleton rows={4} /> : tasks.length === 0 ? (
          <Empty icon="daily">
            No routines yet.
            <Examples items={EXAMPLES} onPick={quickAdd} />
          </Empty>
        ) : (
          <ul className="list">
            {tasks.map((t) => (
              <TaskItem key={t.id} title={t.title} done={t.completed}
                {...(planner
                  ? { gutter: formatTime(t["start-time"]) || "–", meta: t["end-time"] ? `until ${formatTime(t["end-time"])}` : null }
                  : { meta: timeText(t) || null })}
                onToggle={(d) => toggle(t, d)} onOpen={() => setOpenId(t.id)} />
            ))}
          </ul>
        )}
      </section>

      <Fab label="New routine" onClick={() => setCreating({})} />

      {creating && (
        <Modal title="New routine" onClose={() => setCreating(null)}>
          <RoutineForm initial={creating} onCancel={() => setCreating(null)}
            onSaved={() => { setCreating(null); reload(); }} />
        </Modal>
      )}
      {opened && (
        <Modal title="Edit routine" onClose={() => setOpenId(null)}>
          <RoutineForm key={opened.id} task={opened} onCancel={() => setOpenId(null)}
            onSaved={() => { setOpenId(null); reload(); }} onDeleted={reload} />
        </Modal>
      )}
    </div>
  );
}
