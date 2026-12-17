import { progressOf } from "../lib/markdown";
import Icon from "./Icon";

// "3/12" with a tick, for a todo whose description has a checklist.
// text: the Markdown text, or already-counted { done, total }.
export default function ChecklistCount({ text }) {
  const p = progressOf(text);
  if (!p) return null;
  const complete = p.done === p.total;
  return (
    <span className={`checklist-count ${complete ? "complete" : ""}`}
      title={`${p.done} of ${p.total} checklist items done`} aria-label={`${p.done} of ${p.total} checklist items done`}>
      <Icon name="check" size={12} />{p.done}/{p.total}
    </span>
  );
}
