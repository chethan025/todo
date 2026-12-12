import { lazy, Suspense, useState } from "react";
import Icon from "./Icon";

const loadEditor = () => import("./RichEditor");
const RichEditor = lazy(loadEditor);
// Fetch the editor in the background soon after the app starts, so it's
// ready by the time a form opens.
if (typeof window !== "undefined") (window.requestIdleCallback ?? setTimeout)(loadEditor);

const MODE_KEY = "md-field-mode";

// Fit a textarea to its text (CSS sets its minimum and maximum height).
const grow = (el) => {
  if (!el) return;
  el.style.height = "auto";
  el.style.height = `${el.scrollHeight + 2}px`;
};
const savedRaw = () => {
  try { return localStorage.getItem(MODE_KEY) === "raw"; } catch { return false; }
};

// A Markdown text box for descriptions and notes. By default you type into
// the formatted text (bold shows bold, "- [ ] " makes a checkbox…); the </>
// button switches to the raw Markdown and back. The choice is remembered.
// value / onChange(text) work like a textarea's, with the Markdown text.
// tall: in raw mode, start taller and grow with the text (for descriptions).
export default function MarkdownField({ value, onChange, placeholder, rows = 2, ariaLabel, autoFocus, tall = false }) {
  const [raw, setRaw] = useState(savedRaw);
  const toggle = () => {
    const next = !raw;
    setRaw(next);
    try { localStorage.setItem(MODE_KEY, next ? "raw" : "rich"); } catch { /* private mode */ }
  };
  return (
    <div className={`md-field ${raw ? "is-raw" : "is-rich"} ${tall ? "tall" : ""}`} style={{ "--rows": rows }}>
      {raw ? (
        <textarea rows={rows} value={value ?? ""} onChange={(e) => { onChange(e.target.value); if (tall) grow(e.target); }}
          ref={tall ? grow : undefined} placeholder={placeholder} aria-label={ariaLabel} autoFocus={autoFocus} />
      ) : (
        <Suspense fallback={<div className="rich-input is-loading" aria-hidden="true" />}>
          <RichEditor value={value ?? ""} onChange={onChange} placeholder={placeholder} ariaLabel={ariaLabel} autoFocus={autoFocus} />
        </Suspense>
      )}
      <button type="button" className={`md-toggle ${raw ? "on" : ""}`} aria-pressed={raw} onClick={toggle}
        aria-label={raw ? "Show formatted text" : "Show raw Markdown"} title={raw ? "Show formatted text" : "Show raw Markdown"}>
        <Icon name="code" size={16} />
      </button>
    </div>
  );
}
