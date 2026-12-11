import { useRef } from "react";

// Drag to reorder a list, with a handle, for mouse and touch (pointer events,
// so it works on iPhone too). Arrow Up/Down on a focused handle also moves.
//
//   const { listRef, start, keyDown } = useSortable(ids, onReorder);
//   <ul ref={listRef}> …each item has <DragHandle start={start} keyDown={keyDown} id={id} />… </ul>
//
// The list's children must be the items, in the same order as `ids`.
// While dragging, items move with CSS transforms only; onReorder(newIds)
// is called once, on drop.
const EDGE = 56; // px from the top/bottom of the screen where the page scrolls
const MAX_SPEED = 14; // px per frame, at the very edge

export const moveItem = (ids, from, to) => {
  const next = [...ids];
  next.splice(to, 0, next.splice(from, 1)[0]);
  return next;
};

export default function useSortable(ids, onReorder) {
  const listEl = useRef(null);
  const dragging = useRef(null);

  const update = () => {
    const d = dragging.current;
    if (!d) return;
    const dy = d.y + window.scrollY - d.startY;
    const { rects, from, items } = d;
    const center = rects[from].top + rects[from].height / 2 + dy;
    let to = from;
    for (let i = from + 1; i < rects.length; i++) if (center > rects[i].top + rects[i].height / 2) to = i;
    for (let i = from - 1; i >= 0; i--) if (center < rects[i].top + rects[i].height / 2) to = i;
    d.to = to;
    const shift = rects[from].height + d.gap;
    items.forEach((el, i) => {
      if (i === from) el.style.transform = `translateY(${dy}px)`;
      else if (from < to && i > from && i <= to) el.style.transform = `translateY(${-shift}px)`;
      else if (to < from && i >= to && i < from) el.style.transform = `translateY(${shift}px)`;
      else el.style.transform = "";
    });
  };

  const tick = () => {
    const d = dragging.current;
    if (!d) return;
    // Scroll faster the further into the edge zone the pointer is.
    const top = EDGE + (window.innerWidth <= 760 ? 60 : 64); // below the header
    const bottom = window.innerHeight - EDGE - (window.innerWidth <= 760 ? 84 : 0); // above the tab bar
    if (d.y < top) window.scrollBy(0, -MAX_SPEED * Math.min(1, (top - d.y) / EDGE));
    else if (d.y > bottom) window.scrollBy(0, MAX_SPEED * Math.min(1, (d.y - bottom) / EDGE));
    update();
    d.frame = requestAnimationFrame(tick);
  };

  const start = (e, id) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const list = listEl.current;
    const from = ids.indexOf(id);
    if (!list || from < 0 || ids.length < 2) return;
    e.preventDefault();
    const items = [...list.children];
    const rects = items.map((el) => {
      const r = el.getBoundingClientRect();
      return { top: r.top + window.scrollY, height: r.height };
    });
    const gap = rects.length > 1 ? rects[1].top - (rects[0].top + rects[0].height) : 0;
    const move = (ev) => {
      if (dragging.current) dragging.current.y = ev.clientY;
    };
    const end = () => {
      const d = dragging.current;
      dragging.current = null;
      cancelAnimationFrame(d.frame);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      if (d.to !== d.from) onReorder(moveItem(ids, d.from, d.to));
      // Let React put the items in their new order before the transforms go.
      requestAnimationFrame(() => {
        list.classList.remove("sorting");
        items[d.from].classList.remove("dragging");
        items.forEach((el) => { el.style.transform = ""; });
      });
    };
    dragging.current = { from, to: from, items, rects, gap, startY: e.clientY + window.scrollY, y: e.clientY, frame: 0 };
    list.classList.add("sorting");
    items[from].classList.add("dragging");
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    dragging.current.frame = requestAnimationFrame(tick);
  };

  const keyDown = (e, id) => {
    const from = ids.indexOf(id);
    const to = e.key === "ArrowUp" ? from - 1 : e.key === "ArrowDown" ? from + 1 : -1;
    if (to < 0 || to >= ids.length || e.altKey || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    onReorder(moveItem(ids, from, to));
    // Keep focus on the moved item's handle.
    requestAnimationFrame(() => listEl.current?.querySelector(`[data-sort-id="${id}"]`)?.focus());
  };

  return { listRef: listEl, start, keyDown };
}
