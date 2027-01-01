import { useLayoutEffect } from "react";
import { useLookOf } from "../lib/look";

// Lets a dialog move away when it closes, however it is closed: once React has
// taken its element off the page, the element itself goes back for the moment
// its animation takes, with the class "leaving" and out of reach.
// The looks with `panelsLeave` (lib/looks.js) have animations for that, named
// leave-…, in styles/motion.css; where there is none it's gone at once.
export default function useSlideOut(ref) {
  const { panelsLeave = false } = useLookOf();
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !panelsLeave) return;
    return () => {
      // Off the page an element forgets how far it was scrolled.
      const scrolled = [el, ...el.querySelectorAll("*")].filter((x) => x.scrollTop).map((x) => [x, x.scrollTop]);
      queueMicrotask(() => {
        if (el.isConnected) return; // it isn't closing
        el.classList.add("leaving");
        el.inert = true;
        el.setAttribute("aria-hidden", "true");
        document.body.append(el);
        scrolled.forEach(([x, top]) => { x.scrollTop = top; });
        const moves = el.getAnimations({ subtree: true }).filter((a) => a.animationName?.startsWith("leave-"));
        Promise.allSettled(moves.map((a) => a.finished)).then(() => el.remove());
      });
    };
  }, [ref, panelsLeave]);
}
