import { useEffect, useRef } from "react";
import Icon from "./Icon";
import "../styles/look-picker.css";

// A row of looks to pick from, each with a small drawing. Arrow keys move
// between them, like other radio groups. onPick gets the click too, or nothing
// when it was a key.
export default function LookCards({ label, options, value, onPick, className = "" }) {
  const onKey = (e) => {
    const i = options.findIndex((o) => o.value === value);
    const step = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = options[(i + step + options.length) % options.length].value;
    onPick(next);
    e.currentTarget.querySelector(`[data-look-option="${next}"]`)?.focus();
  };
  // On phones the row scrolls: keep the one that is on in view.
  const row = useRef(null);
  useEffect(() => {
    const on = row.current?.querySelector(".on");
    if (on) row.current.scrollLeft = on.offsetLeft - row.current.offsetLeft - (row.current.clientWidth - on.offsetWidth) / 2;
  }, [value]);
  return (
    <div ref={row} className={`look-options ${className}`} role="radiogroup" aria-label={label} onKeyDown={onKey}>
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" data-look-option={o.value}
          aria-checked={value === o.value} tabIndex={value === o.value ? 0 : -1}
          className={`look-option ${value === o.value ? "on" : ""}`} onClick={(e) => onPick(o.value, e)}>
          <span className={`look-preview look-preview-${o.value}`} aria-hidden="true">
            <span className="lp-bar" /><span className="lp-page"><span /><span /><span /></span>
          </span>
          <strong>{o.label}{value === o.value && <Icon name="check" size={14} />}</strong>
          {className && <span className="muted small">{o.text}</span>}
        </button>
      ))}
    </div>
  );
}
