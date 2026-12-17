// "- [ ] item" → "- [x] item" (or back) for the list item that starts at
// `offset` in the Markdown text. Returns null if there's no task box there.
const TASK = /^(\s*(?:[-*+]|\d+[.)])\s+)\[( |x|X)\]/;

export function toggleTaskAt(text, offset) {
  const m = text.slice(offset).match(TASK);
  if (!m) return null;
  const at = offset + m[1].length + 1;
  return text.slice(0, at) + (m[2] === " " ? "x" : " ") + text.slice(at + 1);
}

// Checklist progress in Markdown text: { done, total } for the outermost
// "- [ ]" items (sub-items such as "Plan the details" under each one don't
// count separately), or null if there are none. Code blocks are skipped.
export function checklistProgress(text) {
  if (!text) return null;
  const items = [];
  let fence = false;
  for (const line of text.split("\n")) {
    if (/^\s*(```|~~~)/.test(line)) { fence = !fence; continue; }
    if (fence) continue;
    const m = line.match(/^(\s*)(?:>\s*)*(?:[-*+]|\d+[.)])\s+\[( |x|X)\](?=\s|$)/);
    if (m) items.push({ indent: m[1].replace(/\t/g, "    ").length, done: m[2] !== " " });
  }
  if (!items.length) return null;
  const top = Math.min(...items.map((i) => i.indent));
  const outer = items.filter((i) => i.indent === top);
  return { done: outer.filter((i) => i.done).length, total: outer.length };
}

// Progress from either Markdown text or counts already made ({ done, total },
// e.g. by the database for task lists).
export function progressOf(checklist) {
  if (checklist == null || typeof checklist === "string") return checklistProgress(checklist);
  return checklist.total ? checklist : null;
}

// Markdown as plain lines of text, for short previews (e.g. a card's first
// two lines): drops formatting marks, link targets, images and code fences.
export function plainText(text) {
  return (text ?? "")
    .split("\n")
    .filter((l) => !/^\s*(```|~~~|---+\s*$|\*\*\*+\s*$)/.test(l))
    .map((l) => l
      .replace(/<[^>]+>/g, "")
      .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/^\s*(#{1,6}\s+|>\s*|[-*+]\s+\[[ xX]\]\s+|[-*+]\s+|\d+[.)]\s+)/, "")
      .replace(/(\*\*|__|~~|`)/g, "")
      .replace(/(^|[^\w*])[*_]([^*_]+)[*_](?=[^\w*]|$)/g, "$1$2")
      .trim())
    .filter(Boolean)
    .join("\n");
}
