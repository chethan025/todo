// "- [ ] item" → "- [x] item" (or back) for the list item that starts at
// `offset` in the Markdown text. Returns null if there's no task box there.
const TASK = /^(\s*(?:[-*+]|\d+[.)])\s+)\[( |x|X)\]/;

export function toggleTaskAt(text, offset) {
  const m = text.slice(offset).match(TASK);
  if (!m) return null;
  const at = offset + m[1].length + 1;
  return text.slice(0, at) + (m[2] === " " ? "x" : " ") + text.slice(at + 1);
}
