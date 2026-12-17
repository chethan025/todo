import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { STATUSES, statusLabel } from "../lib/status";
import Icon from "./Icon";

const OPTIONS = [{ value: "", label: "No status" }, ...STATUSES];

// A todo's status as a coloured pill.
// - onChange given: the pill opens a menu of coloured status pills to pick
//   from (also "No status"). Arrow keys move, Enter picks, Escape closes.
// - compact: in a task row: shows nothing when there's no status.
export default function StatusPicker({ value, onChange, compact = false, id }) {
  const v = value || "";
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const btn = useRef(null);
  const menu = useRef(null);

  // Place the menu under the pill (or above it when there's more room).
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const r = btn.current?.getBoundingClientRect();
      const m = menu.current;
      if (!r || !m) return;
      const h = m.offsetHeight;
      const up = innerHeight - r.bottom < h + 12 && r.top > innerHeight - r.bottom;
      m.style.left = `${Math.min(Math.max(8, r.left), innerWidth - m.offsetWidth - 8)}px`;
      m.style.top = up ? `${Math.max(8, r.top - h - 6)}px` : `${r.bottom + 6}px`;
    };
    place();
    addEventListener("resize", place);
    addEventListener("scroll", place, true);
    return () => { removeEventListener("resize", place); removeEventListener("scroll", place, true); };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    menu.current?.querySelectorAll("[role=option]")[active]?.focus();
  }, [open, active]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (!menu.current?.contains(e.target) && !btn.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  if (!onChange) return v ? <span className={`todo-status st-${v}`}>{statusLabel(v)}</span> : null;
  if (compact && !v) return null;

  const close = () => { setOpen(false); btn.current?.focus(); };
  const pick = (next) => {
    close();
    if (next !== v) onChange(next || null);
  };
  const onKey = (e) => {
    e.stopPropagation();
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((i) => (i + 1) % OPTIONS.length); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((i) => (i - 1 + OPTIONS.length) % OPTIONS.length); }
    else if (e.key === "Home") { e.preventDefault(); setActive(0); }
    else if (e.key === "End") { e.preventDefault(); setActive(OPTIONS.length - 1); }
    else if (e.key === "Escape" || e.key === "Tab") { e.preventDefault(); close(); }
  };

  return (
    <>
      <button ref={btn} id={id} type="button" className={`todo-status picker ${v ? `st-${v}` : "st-none"}`}
        aria-haspopup="listbox" aria-expanded={open} aria-label={`Status: ${v ? statusLabel(v) : "none"}`}
        onClick={(e) => {
          e.stopPropagation();
          setActive(Math.max(0, OPTIONS.findIndex((o) => o.value === v)));
          setOpen((o) => !o);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            setActive(Math.max(0, OPTIONS.findIndex((o) => o.value === v)));
            setOpen(true);
          }
        }}>
        <span>{v ? statusLabel(v) : "No status"}</span>
        <Icon name="down" size={12} />
      </button>
      {open && createPortal(
        <ul ref={menu} className="status-menu" role="listbox" aria-label="Status" onKeyDown={onKey}
          onClick={(e) => e.stopPropagation()}>
          {OPTIONS.map((o, i) => (
            <li key={o.value || "none"} role="option" aria-selected={o.value === v} tabIndex={i === active ? 0 : -1}
              className={`status-option ${o.value === v ? "selected" : ""}`}
              onMouseEnter={() => setActive(i)}
              onClick={() => pick(o.value)}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(o.value); } }}>
              <span className={`todo-status ${o.value ? `st-${o.value}` : "st-none"}`}>{o.label}</span>
              {o.value === v && <Icon name="check" size={14} />}
            </li>
          ))}
        </ul>,
        document.body
      )}
    </>
  );
}
