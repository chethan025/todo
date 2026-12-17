import { useState } from "react";
import Icon from "./Icon";

export default function Empty({ icon, children }) {
  return (
    <div className="empty">
      <Icon name={icon} size={22} />
      <div className="empty-text">{children}</div>
    </div>
  );
}

// One-tap examples for an empty list: tapping one adds it.
// onPick(text) returns true on success.
export function Examples({ items, onPick, label = "Try one:" }) {
  const [busy, setBusy] = useState(false);
  return (
    <div className="examples">
      <span className="muted small">{label}</span>
      {items.map((text) => (
        <button key={text} type="button" className="chip example-chip" disabled={busy}
          onClick={async () => { setBusy(true); await onPick(text); setBusy(false); }}>
          <Icon name="plus" size={14} /> {text}
        </button>
      ))}
    </div>
  );
}
