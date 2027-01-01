import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Icon from "./Icon";
import useSlideOut from "../hooks/useSlideOut";

// A dialog over a dimmed page: centred on wide screens, a sheet from
// the bottom on phones. Escape, the close button or a tap on the backdrop close it.
// Focus moves into it when it opens and back to where it was on close;
// Tab stays inside it.
// - title: the heading (a string or a node); ariaLabel when it isn't text
// - footer: actions shown at the bottom
// - backdrop: decoration behind the content; style: for its colours
// - rises: on phones it opens lower and rises as you scroll; needs a DialogNotes inside
// - size: "md" (forms) or "lg" (the task editor)
export default function Modal({ title, ariaLabel, onClose, children, footer, size = "md", className = "", style, backdrop, rises = false }) {
  const ref = useRef(null);
  const all = useRef(null);
  useSlideOut(all);
  const close = useRef(onClose);
  // What had focus before opening (read before a field inside autofocuses).
  const [before] = useState(() => document.activeElement);
  useEffect(() => { close.current = onClose; });

  useEffect(() => {
    const el = ref.current;
    // A field that asked for focus (autoFocus) keeps it; otherwise the
    // dialog itself takes it, so no box opens a keyboard by surprise.
    if (!el?.contains(document.activeElement)) el?.focus({ preventScroll: true });
    document.body.classList.add("modal-open");

    const onKey = (e) => {
      if (e.key === "Escape") {
        // A date picker or menu inside handles its own Escape first.
        if (e.defaultPrevented || document.querySelector(".drp-pop:not(.leaving), .status-menu")) return;
        e.stopPropagation();
        close.current();
      } else if (e.key === "Tab" && el) {
        const items = [...el.querySelectorAll("a[href], button:not(:disabled), input:not(:disabled), select, textarea, [tabindex]:not([tabindex='-1']), [contenteditable=true]")]
          .filter((x) => x.offsetParent !== null);
        if (!items.length) return;
        const [a, b] = [items[0], items.at(-1)];
        if (e.shiftKey && document.activeElement === a) { e.preventDefault(); b.focus(); }
        else if (!e.shiftKey && document.activeElement === b) { e.preventDefault(); a.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      if (!document.querySelector(".modal-backdrop:not(.leaving)")) document.body.classList.remove("modal-open");
      if (before instanceof HTMLElement && document.contains(before)) before.focus({ preventScroll: true });
    };
  }, [before]);

  return createPortal(
    <div ref={all} className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={ref} className={`modal modal-${size} ${className}`} style={style} role="dialog" aria-modal="true"
        aria-label={ariaLabel ?? (typeof title === "string" ? title : undefined)} tabIndex={-1}>
        <div className="modal-head">
          {typeof title === "string" ? <h2>{title}</h2> : title}
          <button type="button" className="icon-btn modal-close" aria-label="Close" title="Close (Esc)" onClick={onClose}>
            <Icon name="close" size={18} />
          </button>
        </div>
        {rises ? <div className="modal-scroll"><div className="modal-body">{children}</div></div>
          : <div className="modal-body">{children}</div>}
        {footer && <div className="modal-foot">{footer}</div>}
        {backdrop}
      </div>
    </div>,
    document.body
  );
}
