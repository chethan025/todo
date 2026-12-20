import { useLayoutEffect, useRef, useState } from "react";

// Long text (a description or note) is cut to about `lines` lines with a
// fade, and "Show all" opens the rest; "Show less" folds it again. Short
// text shows as it is, with no button. The whole text stays in the page,
// so ticking a checklist item or following a link works the same either way.
export default function ReadMore({ children, lines = 7 }) {
  const body = useRef(null);
  const [limit, setLimit] = useState(null); // px height of `lines` lines, when the text is longer
  const [open, setOpen] = useState(false);

  // Re-measure when the text or the width changes.
  useLayoutEffect(() => {
    const el = body.current;
    if (!el) return;
    const measure = () => {
      const lineHeight = parseFloat(getComputedStyle(el).lineHeight) || 22;
      const max = Math.round(lineHeight * lines);
      // A little slack, so text just over the limit isn't cut by a line.
      setLimit(el.scrollHeight > max + lineHeight ? max : null);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [lines]);

  const clamped = limit != null && !open;
  return (
    <div className="read-more">
      <div ref={body} className={`read-more-body ${clamped ? "clamped" : ""}`} style={clamped ? { maxHeight: limit } : undefined}>
        {children}
      </div>
      {limit != null && (
        <button type="button" className="link-btn read-more-btn" aria-expanded={open}
          onClick={(e) => { e.stopPropagation(); setOpen((o) => !o); }}>
          {open ? "Show less" : "Show all"}
        </button>
      )}
    </div>
  );
}
