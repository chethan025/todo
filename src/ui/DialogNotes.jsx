import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Icon from "./Icon";
import TaskNotes from "./TaskNotes";
import "../styles/task-details.css";

const phone = () => matchMedia("(max-width: 760px)").matches;

// The notes at the end of a task's or event's dialog. On phones the dialog
// first ends at this heading, so you see the details, the description and
// that there's more; scrolling, or the heading's arrow, opens it up.
// count: from the list, before the notes themselves are loaded; the rest as in TaskNotes.
export default function DialogNotes({ count, ...notes }) {
  const section = useRef(null);
  const [folded, setFolded] = useState(phone);
  const height = useRef(0); // the folded body's, to grow from

  useLayoutEffect(() => {
    const body = section.current.closest(".modal-body");
    if (!folded) {
      // From the folded height to its own.
      const to = body.offsetHeight;
      if (height.current && to > height.current && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        body.animate([{ height: `${height.current}px` }, { height: `${to}px` }], { duration: 350, easing: "cubic-bezier(.2, .8, .2, 1)" });
      }
      return;
    }
    const fit = () => {
      const head = section.current.firstElementChild.getBoundingClientRect();
      body.style.maxHeight = `${Math.ceil(head.bottom - body.getBoundingClientRect().top + body.scrollTop) + 8}px`;
      height.current = body.offsetHeight;
    };
    fit();
    const sizes = new ResizeObserver(fit);
    [...body.children].forEach((el) => sizes.observe(el));
    return () => { sizes.disconnect(); body.style.maxHeight = ""; };
  }, [folded]);

  useEffect(() => {
    if (!folded) return;
    const body = section.current.closest(".modal-body");
    const open = () => { if (body.scrollTop > 4) setFolded(false); };
    const turned = () => { if (!phone()) setFolded(false); };
    body.addEventListener("scroll", open, { passive: true });
    window.addEventListener("resize", turned);
    return () => { body.removeEventListener("scroll", open); window.removeEventListener("resize", turned); };
  }, [folded]);

  return (
    <section className="panel-section" ref={section} onFocus={(e) => { if (!e.target.closest(".notes-more")) setFolded(false); }}>
      <div className="panel-section-head">
        <h3>Notes{count ? <span className="count">{count}</span> : null}</h3>
        {folded && (
          <button type="button" className="icon-btn sm notes-more" aria-label="Show notes" title="Show notes" onClick={() => setFolded(false)}>
            <Icon name="down" size={16} />
          </button>
        )}
      </div>
      <TaskNotes {...notes} />
    </section>
  );
}
