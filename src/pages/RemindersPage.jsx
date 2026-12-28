import { useState } from "react";
import useLoader from "../hooks/useLoader";
import { loadTodos } from "../lib/api";
import { addReminder, editReminder, removeReminder, tickReminder } from "../lib/changes";
import { completedText, localDate } from "../lib/date";
import { withDone } from "../lib/status";
import TaskItem from "../ui/TaskItem";
import TaskForm from "../ui/TaskForm";
import Modal from "../ui/Modal";
import Checkbox from "../ui/Checkbox";
import QuickAdd, { Fab } from "../ui/QuickAdd";
import Empty, { Examples } from "../ui/Empty";
import Skeleton from "../ui/Skeleton";
import LoadFailed from "../ui/LoadFailed";
import Icon from "../ui/Icon";
import Level from "../ui/brim/Level";
import { InlineTitle, InlineDescription } from "../ui/InlineEdit";

const EXAMPLES = ["Call the bank", "Book a dentist appointment", "Return the parcel"];

// A reminder opened in a modal: edit the title and note in place.
function ReminderEditor({ task: listTask, onClose }) {
  const [task, setTask] = useState(listTask);
  const save = async (fields) => {
    const before = task;
    const next = { ...task, ...fields };
    setTask(next);
    const ok = await editReminder(task.id, next);
    if (!ok) setTask(before);
    return ok;
  };
  return (
    <Modal size="lg" onClose={onClose} ariaLabel={`Reminder: ${task.title}`} className="task-editor"
      title={
        <div className="editor-title">
          <Checkbox checked={task.completed} label={`Mark "${task.title}" ${task.completed ? "not done" : "done"}`}
            onChange={(d) => { setTask((t) => withDone(t, d)); tickReminder(task, d); }} />
          <InlineTitle value={task.title} onSave={(title) => save({ title })} />
        </div>
      }
      footer={
        <>
          <button type="button" className="btn btn-danger-solid" onClick={() => { onClose(); removeReminder(task.id); }}>
            <Icon name="trash" size={16} /> Delete
          </button>
          <span className="spacer" />
          <button type="button" className="btn btn-primary" onClick={onClose}>Done</button>
        </>
      }>
      {task.completed && <p className="muted small">{completedText(task.completed_at)}</p>}
      <section className="panel-section">
        <div className="panel-section-head"><h3>Note</h3></div>
        <InlineDescription value={task.note ?? ""} placeholder="Add a note…" onSave={(note) => save({ note })} />
      </section>
    </Modal>
  );
}

export default function RemindersPage({ param }) {
  const todos = useLoader(loadTodos, "todos");
  const { data, loading } = todos;
  const [showDone, setShowDone] = useState(null); // null: closed, unless opening a completed item
  const [openId, setOpenId] = useState(param);
  const [linked, setLinked] = useState(param);
  if (param !== linked) {
    setLinked(param);
    if (param) setOpenId(param);
  }
  const [creating, setCreating] = useState(null);

  const all = data ?? [];
  const open = all.filter((t) => !t.completed);
  const done = all.filter((t) => t.completed);
  // The level is what was open today: older finished ones don't count.
  const doneToday = done.filter((t) => t.completed_at && localDate(new Date(t.completed_at)) === localDate()).length;
  const showDoneNow = showDone ?? done.some((t) => t.id === param);
  const opened = openId && all.find((t) => t.id === openId);

  const row = (t) => (
    <TaskItem key={t.id} title={t.title} done={t.completed}
      meta={t.completed ? completedText(t.completed_at) : null}
      onToggle={(d) => tickReminder(t, d)} onOpen={() => setOpenId(t.id)} focused={param === t.id} />
  );

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <p className="eyebrow">Anytime</p>
          <h1>Reminders</h1>
          <p className="muted">Things to do without a fixed date.</p>
        </div>
        {data && <Level left={open.length} total={open.length + doneToday} label={`${open.length} open`} />}
      </div>

      <section className="card">
        <QuickAdd placeholder="Add a reminder…" label="New reminder"
          onAdd={(title) => addReminder({ title })} onDetails={(title) => setCreating({ title })} />
        <h2>Open <span className="count">{open.length}</span></h2>
        {loading ? <Skeleton rows={4} /> : todos.failed ? <LoadFailed loader={todos} /> : open.length === 0 ? (
          <Empty icon="bell">
            {done.length ? "Nothing open. Nice." : "No reminders yet."}
            {!done.length && <Examples items={EXAMPLES} onPick={(title) => addReminder({ title })} />}
          </Empty>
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

      <Fab label="New reminder" onClick={() => setCreating({})} />

      {creating && (
        <Modal title="New reminder" onClose={() => setCreating(null)}>
          <TaskForm kind="reminder" initial={creating} submitLabel="Add reminder"
            onCancel={() => setCreating(null)} onSubmit={({ title, note }) => addReminder({ title, note })} />
        </Modal>
      )}

      {opened && (
        <ReminderEditor key={opened.id} task={opened} onClose={() => setOpenId(null)} />
      )}
    </div>
  );
}
