import { useLayoutEffect, useRef, useState } from "react";
import Icon from "./Icon";
import TaskNotes from "./TaskNotes";
import "../styles/task-details.css";

const phone = () => matchMedia("(max-width: 760px)").matches;
const glide = () => (matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");

// The notes at the end of a task's or event's dialog. On phones the dialog
// first ends at this heading, so you see the details, the description and
// that there's more. Scrolling raises it as far as the finger moves, up to
// its full height, and lowers it on the way back; the heading's arrow does it
// at once. How the content keeps still meanwhile is in task-details.css.
// - goes in a Modal with `rises`
// - count: from the list, before the notes themselves are loaded; the rest as in TaskNotes
export default function DialogNotes({ count, ...notes }) {
  const section = useRef(null);
  const run = useRef(0); // px from the first height to the full one
  const [low, setLow] = useState(phone);

  useLayoutEffect(() => {
    const box = section.current.closest(".modal-scroll");
    const body = box.firstElementChild;
    let first = 0;
    const follow = () => {
      if (!run.current) return setLow(false);
      const up = Math.min(Math.max(0, box.scrollTop), run.current);
      box.style.maxHeight = `${first + up}px`;
      setLow(up < run.current / 2);
    };
    const measure = () => {
      const at = box.scrollTop;
      box.style.maxHeight = "";
      box.style.setProperty("--run", "0px");
      const full = box.offsetHeight;
      const head = section.current.firstElementChild;
      first = Math.ceil(head.getBoundingClientRect().bottom - body.getBoundingClientRect().top) + 8;
      run.current = phone() ? Math.max(0, full - first) : 0;
      box.style.setProperty("--run", `${run.current}px`);
      box.scrollTop = at;
      follow();
    };
    measure();
    const sizes = new ResizeObserver(measure);
    [body, ...body.children].forEach((el) => sizes.observe(el));
    box.addEventListener("scroll", follow, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      sizes.disconnect();
      box.removeEventListener("scroll", follow);
      window.removeEventListener("resize", measure);
      box.style.maxHeight = "";
      box.style.removeProperty("--run");
    };
  }, []);

  // Up to its full height, then on to the notes.
  const raise = () => {
    const box = section.current.closest(".modal-scroll");
    const past = section.current.getBoundingClientRect().top - box.firstElementChild.getBoundingClientRect().top;
    box.scrollTo({ top: run.current + past, behavior: glide() });
  };

  return (
    <section className="panel-section" ref={section}
      onFocus={(e) => { if (low && !e.target.closest(".notes-more")) raise(); }}>
      <div className="panel-section-head">
        <h3>Notes{count ? <span className="count">{count}</span> : null}</h3>
        {/* On phones it keeps its place when hidden, or the dialog would hop. */}
        <button type="button" className="icon-btn sm notes-more" aria-label="Show notes" title="Show notes" onClick={raise}
          style={{ visibility: low ? undefined : "hidden" }}>
          <Icon name="down" size={16} />
        </button>
      </div>
      <TaskNotes {...notes} />
    </section>
  );
}
