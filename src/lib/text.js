// Markdown source → readable plain text (for search snippets).
export function plainText(md = "") {
  return md
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1") // [label](url) → label
    .replace(/^\s*(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?/gm, "") // list markers, [ ] boxes
    .replace(/^\s*#{1,6}\s+|^\s*>\s?/gm, "") // headings, quotes
    .replace(/(\*\*|__|~~|`)/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

// A short piece of `text` around the first match of `q`, with … where cut.
// If the match is only in hidden Markdown (e.g. a link's address), the raw
// text is used so the match still shows.
export function snippet(text, q, before = 40, after = 90) {
  let plain = plainText(text);
  let i = plain.toLowerCase().indexOf(q.toLowerCase());
  if (i < 0) {
    plain = (text ?? "").replace(/\s+/g, " ").trim();
    i = plain.toLowerCase().indexOf(q.toLowerCase());
  }
  if (i < 0) return plain.length > before + after ? `${plain.slice(0, before + after)}…` : plain;
  const start = Math.max(0, i - before);
  const end = Math.min(plain.length, i + q.length + after);
  return `${start > 0 ? "…" : ""}${plain.slice(start, end)}${end < plain.length ? "…" : ""}`;
}
