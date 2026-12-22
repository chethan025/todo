import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Icon from "./Icon";
import { useGlassKit } from "../lib/look";

// The quick-add bar at the top of a list: type a title and press Enter.
// "Details" opens the full form (in a modal) with what you typed.
// - onAdd(title) returns true on success
// - onDetails(title) opens the full form
// Pressing N anywhere (outside a text box) focuses the bar on the page
// ("app:new-task", see AppShell).
export default function QuickAdd({ placeholder = "Add a task…", onAdd, onDetails, label = "New task" }) {
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const focus = (e) => {
      if (e.defaultPrevented || !ref.current || ref.current.offsetParent === null) return; // the first bar on the page wins
      e.preventDefault();
      ref.current.focus();
      ref.current.scrollIntoView({ block: "center", behavior: "smooth" });
    };
    window.addEventListener("app:new-task", focus);
    return () => window.removeEventListener("app:new-task", focus);
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!text.trim() || saving) return;
    setSaving(true);
    const ok = await onAdd(text.trim());
    setSaving(false);
    if (ok) setText("");
  };

  return (
    <form className="quick-add-bar" onSubmit={submit}>
      <Icon name="plus" size={18} className="quick-add-icon" />
      <input ref={ref} value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} aria-label={label}
        enterKeyHint="done" />
      {text.trim() ? <kbd className="quick-add-kbd" aria-hidden="true">↵</kbd> : <kbd className="quick-add-kbd" aria-hidden="true" title="Press N to jump here">N</kbd>}
      {onDetails && (
        <button type="button" className="btn btn-ghost btn-sm quick-add-details" onClick={() => { onDetails(text.trim()); setText(""); }}
          title="Add with dates, status and a description">
          Details
        </button>
      )}
    </form>
  );
}

// The round "+" button on phones (bottom right, above the tab bar).
export function Fab({ label, onClick }) {
  const kit = useGlassKit();
  return createPortal(
    kit ? (
      <kit.GlassButton material="tinted" className="fab" aria-label={label} title={label} onClick={() => { onClick(); }}>
        <Icon name="plus" size={24} />
      </kit.GlassButton>
    ) : <button type="button" className="fab" aria-label={label} title={label} onClick={onClick}>
      <Icon name="plus" size={24} />
    </button>,
    document.body
  );
}
