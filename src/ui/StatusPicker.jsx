import { STATUSES, statusLabel } from "../lib/status";
import Icon from "./Icon";

// A todo's status as a coloured pill.
// - onChange given: the pill is a dropdown to change it (also "No status").
// - compact: in a task row: shows nothing when there's no status.
export default function StatusPicker({ value, onChange, compact = false, id }) {
  const v = value || "";
  if (!onChange) return v ? <span className={`todo-status st-${v}`}>{statusLabel(v)}</span> : null;
  if (compact && !v) return null;
  return (
    <span className={`todo-status picker ${v ? `st-${v}` : "st-none"}`}
      onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
      <select id={id} value={v} aria-label="Status" onChange={(e) => onChange(e.target.value || null)}>
        <option value="">No status</option>
        {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
      </select>
      <span aria-hidden="true">{v ? statusLabel(v) : "No status"}</span>
      <Icon name="down" size={12} />
    </span>
  );
}
