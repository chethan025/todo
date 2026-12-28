import { bySortOrder, setSortOrders } from "../lib/api";
import useSortable from "./useSortable";

// The order of a list of notes: pinned ones first, and within each group the
// dragged order, then notes never dragged, in the given order. Returns the
// two groups to draw ({ notes, listRef, start, keyDown }, the last three for
// dragging) and togglePin(note).
// - notes: the ones shown; compare(a, b): the order of those never dragged
// - table, pin(id, pinned, sortOrder): where they're saved
// - loader: the list's loader, changed at once and reloaded if a save fails
export default function useNotesOrder({ notes, compare, table, pin, loader: { setData, reload } }) {
  const pinned = notes.filter((n) => n.pinned).sort(bySortOrder(compare, true));
  const others = notes.filter((n) => !n.pinned).sort(bySortOrder(compare, true));

  const reorder = (group) => async (ids) => {
    setData((list) => list.map((n) => (ids.includes(n.id) ? { ...n, sort_order: ids.indexOf(n.id) } : n)));
    if (!(await setSortOrders(table, ids, group))) reload();
  };
  const pinnedDrag = useSortable(pinned.map((n) => n.id), reorder(pinned));
  const othersDrag = useSortable(others.map((n) => n.id), reorder(others));

  // A newly pinned note goes to the top of the pinned ones; an unpinned one
  // to the top of the rest.
  const togglePin = async (n) => {
    const target = n.pinned ? others : pinned;
    const top = Math.min(0, ...target.map((x) => x.sort_order ?? 0)) - 1;
    setData((list) => list.map((x) => (x.id === n.id ? { ...x, pinned: !n.pinned, sort_order: top } : x)));
    if (!(await pin(n.id, !n.pinned, top))) reload();
  };

  return { pinned: { notes: pinned, ...pinnedDrag }, others: { notes: others, ...othersDrag }, togglePin };
}
