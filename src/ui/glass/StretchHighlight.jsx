import { useEffect, useLayoutEffect, useRef } from "react";

// Glass: the pill behind the open page in a list of pages. On its way to
// another page its front edge goes first, so it stretches over both; then the
// back edge snaps after it, a little too far, and it settles.
//
// Put it in the list (position: relative; isolation: isolate), beside the
// links. It lies behind the child with the class `active`, with its corners,
// and is gone when there is none. Only its clip-path moves: the element itself
// covers the whole list, and SPARE px around it to swell into.
export default function StretchHighlight() {
  const ref = useRef(null);
  const now = useRef({ active: null, box: null, move: null });

  // After every render: the open page, or the list itself, may have changed.
  useLayoutEffect(() => { follow(ref.current, now.current, true); });
  useEffect(() => {
    const state = now.current;
    const sizes = new ResizeObserver(() => follow(ref.current, state, false));
    sizes.observe(ref.current.parentElement);
    return () => { sizes.disconnect(); state.move?.animation.cancel(); };
  }, []);

  return <span ref={ref} className="stretch-highlight" aria-hidden="true" />;
}

const SPARE = 4;
const TIME = 650; // ms, for the whole move
const LAG = 70; // ms the back edge waits

// How far a spring is after `ms` (0 to 1, and past it where it overshoots).
// `damping` below 1 overshoots; `speed` in radians per second.
function spring(ms, speed, damping) {
  if (ms <= 0) return 0;
  const t = ms / 1000;
  const wave = speed * Math.sqrt(1 - damping * damping);
  return 1 - Math.exp(-damping * speed * t) * (Math.cos(wave * t) + ((damping * speed) / wave) * Math.sin(wave * t));
}
const front = (ms) => spring(ms, 22, 0.85);
const back = (ms) => spring(ms - LAG, 24, 0.5);

// Where an edge is between two places. Past its goal it goes no further than
// suits the pill, however long the way was.
function edge(from, to, x, size) {
  const way = to - from;
  return x <= 1 ? from + way * x : to + Math.sign(way) * Math.min(Math.abs(way), size * 1.6) * (x - 1);
}

// The pill `ms` after it left `a` for `b`. Stretched it gets thinner, and
// short of its length thicker, like something with a volume.
function pillAt(a, b, ms) {
  const column = Math.abs(b.y - a.y) >= Math.abs(b.x - a.x);
  const [at, size, across, width] = column ? ["y", "h", "x", "w"] : ["x", "w", "y", "h"];
  const ahead = b[at] >= a[at];
  const start = edge(a[at], b[at], (ahead ? back : front)(ms), b[size]);
  const end = edge(a[at] + a[size], b[at] + b[size], (ahead ? front : back)(ms), b[size]);
  const length = Math.max(end - start, b[size] * 0.5);
  const thinner = Math.max(-3, Math.min(4, (length / b[size] - 1) * 6));
  const x = Math.min(1, front(ms));
  return {
    [at]: ahead ? end - length : start, [size]: length,
    [across]: a[across] + (b[across] - a[across]) * x + thinner,
    [width]: a[width] + (b[width] - a[width]) * x - 2 * thinner,
  };
}

function follow(el, state, travel) {
  const list = el.parentElement;
  const active = [...list.children].find((c) => c.classList.contains("active")) ?? null;
  const box = active && { x: active.offsetLeft, y: active.offsetTop, w: active.offsetWidth, h: active.offsetHeight };
  const moved = active !== state.active;
  if (!moved && JSON.stringify(box) === JSON.stringify(state.box)) return;

  // From where it is now, also halfway to another page.
  const from = state.move ? pillAt(state.move.from, state.box, state.move.animation.currentTime ?? 0) : state.box;
  state.move?.animation.cancel();
  Object.assign(state, { active, box, move: null });
  el.style.opacity = box?.w ? 1 : 0;
  if (!box?.w) return;

  const all = { w: list.clientWidth, h: list.clientHeight };
  const corner = getComputedStyle(active).borderTopLeftRadius;
  const clip = ({ x, y, w, h }) => `inset(${[y, all.w - x - w, all.h - y - h, x].map((v) => `${(v + SPARE).toFixed(2)}px`).join(" ")} round ${corner})`;
  el.style.clipPath = clip(box);

  if (!travel || !moved || !from?.w || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const frames = Array.from({ length: 40 }, (_, i) => ({ clipPath: clip(i === 39 ? box : pillAt(from, box, (i / 39) * TIME)) }));
  const animation = el.animate(frames, TIME);
  state.move = { from, animation };
  animation.onfinish = () => { if (state.move?.animation === animation) state.move = null; };
}
