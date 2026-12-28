// The pinned notes, then the rest (hooks/useNotesOrder).
// - render(note, drag): one note's <li>; drag is { start, keyDown } for its
//   handle, or null when it can't be moved
// - fixed: the order can't be changed now (e.g. the list is filtered)
export default function NoteGroups({ order, render, fixed = false }) {
  return [order.pinned, order.others].map(({ notes, listRef, start, keyDown }, i) => notes.length > 0 && (
    <ul key={i} className={i === 0 ? "note-list pinned-notes" : "note-list"} ref={listRef}>
      {notes.map((n) => render(n, !fixed && notes.length > 1 ? { start, keyDown } : null))}
    </ul>
  ));
}
