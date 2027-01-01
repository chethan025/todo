import { useEffect, useLayoutEffect, useRef } from "react";

// Phones: swipe the page sideways for the next or previous one. The page
// follows the finger; let go far enough, or fast enough, and the next one
// comes in beside it.
// - ref: the <main>; its touch-action (styles/motion.css) leaves sideways to us
// - pages: the routes, in order; route: the open one
//
// What moves sideways itself keeps its own swipe: see `taken`.
const EDGE = 24; // px at the screen's sides, for the browser's own back swipe
const START = 10; // px before it counts as a swipe
const TIME = 320;
const EASE = "cubic-bezier(0.23, 1, 0.32, 1)";

const phone = () => matchMedia("(max-width: 760px)").matches;
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// Is this the place of something that is dragged or scrolled sideways?
function taken(target, main) {
  if (target.closest("input, textarea, select, [contenteditable=true], .drag-handle, [role=slider], [role=radiogroup]")) return true;
  for (let el = target; el && el !== main; el = el.parentElement) {
    if (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true;
  }
  return false;
}

export default function useSwipePages(ref, pages, route) {
  const turned = useRef(null); // the page just swiped away: { old, by, way }

  useEffect(() => {
    const main = ref.current;
    const at = pages.indexOf(route);
    if (at < 0) return;
    let swipe = null; // { id, x, y, by, moving, last: the latest moves }

    const end = () => {
      swipe = null;
      main.style.translate = "";
    };
    const back = () => {
      const { by, moving } = swipe;
      end();
      if (moving && !still()) main.animate([{ translate: `${by}px 0` }, { translate: "0 0" }], { duration: 250, easing: EASE });
    };
    const down = (e) => {
      if (swipe) return back(); // a second finger
      if (e.pointerType !== "touch" || !e.isPrimary || !phone()) return;
      if (e.clientX < EDGE || e.clientX > innerWidth - EDGE || taken(e.target, main)) return;
      swipe = { id: e.pointerId, x: e.clientX, y: e.clientY, by: 0, moving: false, last: [] };
    };
    const move = (e) => {
      if (e.pointerId !== swipe?.id) return;
      const x = e.clientX - swipe.x, y = e.clientY - swipe.y;
      if (!swipe.moving) {
        if (Math.hypot(x, y) < START) return;
        if (Math.abs(x) < Math.abs(y) * 1.5) return end(); // not sideways
        swipe.moving = true;
      }
      // Nothing beyond the first and last page: it gives a little.
      swipe.by = pages[at - Math.sign(x)] ? x : x / 5;
      swipe.last = [...swipe.last.slice(-4), { x, t: e.timeStamp }];
      main.style.translate = `${swipe.by}px 0`;
    };
    const up = (e) => {
      if (e.pointerId !== swipe?.id) return;
      const { by, moving, last } = swipe;
      const way = by < 0 ? 1 : -1;
      const to = pages[at + way];
      const speed = last.length > 1 ? (last.at(-1).x - last[0].x) / Math.max(1, e.timeStamp - last[0].t) : 0; // px per ms
      const far = Math.abs(by) > innerWidth * 0.3 && speed * way < 0.2;
      const fast = Math.abs(by) > 30 && speed * way < -0.4;
      if (!moving || !to || !(far || fast)) return back();
      if (!still()) turned.current = { old: picture(main), by, way, to };
      end();
      window.location.hash = `#/${to}`;
    };
    const cancel = (e) => { if (e.pointerId === swipe?.id) back(); };

    const on = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: cancel };
    for (const [name, fn] of Object.entries(on)) main.addEventListener(name, fn);
    return () => {
      for (const [name, fn] of Object.entries(on)) main.removeEventListener(name, fn);
      main.style.translate = "";
    };
  }, [ref, pages, route]);

  // The new page is there: it comes in, and the old one's picture goes.
  useLayoutEffect(() => {
    const turn = turned.current;
    turned.current = null;
    if (turn?.to !== route) return;
    const main = ref.current;
    const { old, by, way } = turn;
    // The page as a whole moves now, so its parts don't arrive as well.
    for (const a of main.getAnimations({ subtree: true })) {
      if (Number.isFinite(a.effect.getComputedTiming().endTime)) a.finish();
    }
    const slide = (el, from, to) => el.animate([{ translate: `${from}px 0` }, { translate: `${to}px 0` }], { duration: TIME, easing: EASE });
    main.after(old);
    slide(main, by + way * innerWidth, 0);
    slide(old, by, -way * innerWidth).finished.catch(() => {}).then(() => old.remove());
  }, [ref, route]);
}

// A copy of the page as it stands on the screen, to move away.
function picture(main) {
  const { top, height } = main.getBoundingClientRect();
  const was = main.style.translate;
  main.style.translate = "";
  const copy = main.cloneNode(true);
  main.style.translate = was;
  // What was drawn on a canvas isn't copied along.
  const drawn = main.querySelectorAll("canvas");
  copy.querySelectorAll("canvas").forEach((c, i) => {
    if (drawn[i].width && drawn[i].height) c.getContext("2d")?.drawImage(drawn[i], 0, 0);
  });
  copy.removeAttribute("id");
  copy.querySelectorAll("[id]").forEach((x) => x.removeAttribute("id"));
  copy.classList.add("swiped-away");
  copy.inert = true;
  copy.setAttribute("aria-hidden", "true");
  Object.assign(copy.style, { top: `${top}px`, height: `${height}px` });
  return copy;
}
