import TaskItem from "./TaskItem";
import StatusPicker from "./StatusPicker";
import { DueBadge } from "./TaskBits";
import { completedText } from "../lib/date";

// A scheduled or project task in a list: title, status and due date only.
// The rest is in the editor that the title opens.
// - onStatus(status): the pill is a dropdown (otherwise read-only)
export default function TaskRow({ task: t, onToggle, onStatus, onOpen, handle, focused, today }) {
  return (
    <TaskItem title={t.title} done={t.completed} handle={handle} focused={focused}
      meta={t.completed ? completedText(t.completed_at, today) : null}
      status={t.status && <StatusPicker compact value={t.status} onChange={onStatus} />}
      badge={<DueBadge task={t} today={today} />}
      onToggle={onToggle} onOpen={onOpen} />
  );
}
