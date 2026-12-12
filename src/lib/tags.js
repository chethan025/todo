// Tags are stored lowercase, without "#", with spaces as dashes:
// "Client Work" → "client-work".
export const normalizeTag = (text) =>
  text.trim().replace(/^#+/, "").trim().toLowerCase().replace(/[\s,]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 30);

// Every tag used by the given todos, with how many use it, A→Z.
export function tagCounts(todos) {
  const counts = new Map();
  for (const t of todos) for (const tag of t.tags ?? []) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  return [...counts].map(([tag, count]) => ({ tag, count })).sort((a, b) => a.tag.localeCompare(b.tag));
}

// True if the todo has every one of the selected tags.
export const hasTags = (todo, selected) => selected.every((tag) => (todo.tags ?? []).includes(tag));
