// Markdown keyboard shortcuts for every text field in the app
// (installed once, in AppShell):
//   Ctrl/⌘+B bold · Ctrl/⌘+I italic · Ctrl/⌘+Shift+X strikethrough
//   Ctrl/⌘+E code · Ctrl/⌘+K link · Ctrl/⌘+Enter save the form
//   Enter in a list line continues the list (- item, 1. item, - [ ] task);
//   Enter on an empty list item ends the list.

const WRAPS = { b: "**", i: "*", e: "`" };
const LIST = /^(\s*)([-*+]|\d+[.)])(\s+)(\[[ xX]\]\s+)?/;

const isTextField = (el) =>
  el instanceof HTMLTextAreaElement ||
  (el instanceof HTMLInputElement && (el.type === "text" || el.type === "search" || !el.getAttribute("type")));

// Replace [start, end) with text, keeping undo where the browser supports it,
// then select [selStart, selEnd) (offsets within the new text).
function replace(el, start, end, text, selStart = text.length, selEnd = selStart) {
  el.focus();
  el.setSelectionRange(start, end);
  const done = document.execCommand?.("insertText", false, text);
  if (!done) {
    el.setRangeText(text, start, end, "end");
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }
  el.setSelectionRange(start + selStart, start + selEnd);
}

function toggleWrap(el, mark) {
  const { value, selectionStart: s, selectionEnd: e } = el;
  const n = mark.length;
  // Already wrapped (marks just outside the selection): unwrap.
  if (s >= n && value.slice(s - n, s) === mark && value.slice(e, e + n) === mark) {
    const inner = value.slice(s, e);
    replace(el, s - n, e + n, inner, 0, inner.length);
    return;
  }
  const inner = value.slice(s, e);
  replace(el, s, e, mark + inner + mark, n, n + inner.length);
}

function link(el) {
  const { value, selectionStart: s, selectionEnd: e } = el;
  const label = value.slice(s, e);
  if (label) {
    const text = `[${label}](url)`;
    replace(el, s, e, text, label.length + 3, label.length + 6); // select "url"
  } else {
    replace(el, s, e, "[text](url)", 1, 5); // select "text"
  }
}

// Enter inside a list item. Returns true if it handled the key.
function continueList(el) {
  const { value, selectionStart: s, selectionEnd: e } = el;
  if (s !== e) return false;
  const lineStart = value.lastIndexOf("\n", s - 1) + 1;
  const line = value.slice(lineStart, s);
  const m = line.match(LIST);
  if (!m) return false;
  const [marker, indent, bullet, gap, task] = m;
  if (line.slice(marker.length).trim() === "" && value.slice(s).split("\n")[0].trim() === "") {
    // Empty item: end the list.
    replace(el, lineStart, s, "");
    return true;
  }
  const num = bullet.match(/^(\d+)([.)])$/);
  const next = num ? `${Number(num[1]) + 1}${num[2]}` : bullet;
  replace(el, s, e, `\n${indent}${next}${gap}${task ? "[ ] " : ""}`);
  return true;
}

function onKeyDown(e) {
  const el = e.target;
  if (!isTextField(el) || e.isComposing || el.readOnly || el.disabled) return;
  const mod = e.metaKey || e.ctrlKey;
  const key = e.key.toLowerCase();

  if (mod && key === "enter") {
    const form = el.form;
    if (form) {
      e.preventDefault();
      form.requestSubmit();
    }
    return;
  }
  if (mod && !e.altKey) {
    if (!e.shiftKey && WRAPS[key]) {
      e.preventDefault();
      toggleWrap(el, WRAPS[key]);
    } else if (e.shiftKey && key === "x") {
      e.preventDefault();
      toggleWrap(el, "~~");
    } else if (!e.shiftKey && key === "k") {
      e.preventDefault();
      link(el);
    }
    return;
  }
  if (key === "enter" && !e.shiftKey && !e.altKey && el instanceof HTMLTextAreaElement) {
    if (continueList(el)) e.preventDefault();
  }
}

export function installMarkdownShortcuts() {
  document.addEventListener("keydown", onKeyDown);
  return () => document.removeEventListener("keydown", onKeyDown);
}
