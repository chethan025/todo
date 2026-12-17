import { useEffect, useRef, useState } from "react";
import { addDays, formatDate, localDate } from "../lib/date";
import Icon from "./Icon";

// One calendar for a date or a date range (like Shopify's analytics picker).
// - mode "range": first tap sets the start, second tap the end. Applying
//   with only a start means a one-day range (end = "").
// - mode "single": one tap picks the date.
// Values are YYYY-MM-DD strings ("" for none). Changes are only passed to
// onChange when Apply is pressed; Cancel, Escape or a tap outside discard them.

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const monthStart = (ymd) => `${ymd.slice(0, 7)}-01`;
function addMonths(first, n) {
  const [y, m] = first.split("-").map(Number);
  return localDate(new Date(y, m - 1 + n, 1));
}
function monthLabel(first) {
  const [y, m] = first.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: "long", year: "numeric" });
}
// Day cells for a month, padded with nulls so the 1st falls on its weekday.
function monthDays(first) {
  const [y, m] = first.split("-").map(Number);
  const pad = new Date(y, m - 1, 1).getDay();
  const count = new Date(y, m, 0).getDate();
  return [
    ...Array(pad).fill(null),
    ...Array.from({ length: count }, (_, i) => `${first.slice(0, 8)}${String(i + 1).padStart(2, "0")}`),
  ];
}
const fmt = (d) => (d ? formatDate(d, { weekday: false }) : "");

function presets(mode, today) {
  if (mode === "single") {
    return [
      { label: "Today", start: today },
      { label: "Tomorrow", start: addDays(today, 1) },
      { label: "In a week", start: addDays(today, 7) },
    ];
  }
  const dow = new Date().getDay();
  const sat = addDays(today, (6 - dow + 7) % 7);
  return [
    { label: "Today", start: today, end: "" },
    { label: "Tomorrow", start: addDays(today, 1), end: "" },
    { label: "This weekend", start: dow === 0 ? today : sat, end: dow === 0 ? "" : addDays(sat, 1) },
    { label: "Next 7 days", start: today, end: addDays(today, 6) },
  ];
}

function Month({ first, start, end, hover, today, onPick, onHover }) {
  // While choosing the end, preview the range up to the hovered day.
  const rangeEnd = end || (start && hover && hover > start ? hover : "");
  return (
    <div className="cal-month">
      <div className="cal-weekdays">{WEEKDAYS.map((d) => <span key={d}>{d}</span>)}</div>
      <div className="cal-grid" onMouseLeave={() => onHover("")}>
        {monthDays(first).map((d, i) => {
          if (!d) return <span key={`pad-${i}`} />;
          const isStart = d === start;
          const isEnd = d === rangeEnd;
          const inRange = start && rangeEnd && d > start && d < rangeEnd;
          const cls = [
            "cal-day",
            isStart && "start",
            isEnd && "end",
            (isStart || isEnd) && "selected",
            inRange && "in-range",
            start && rangeEnd && rangeEnd !== start && isStart && "has-range",
            d === today && "today",
          ].filter(Boolean).join(" ");
          return (
            <button
              key={d}
              type="button"
              className={cls}
              aria-label={formatDate(d)}
              aria-pressed={isStart || isEnd}
              onClick={() => onPick(d)}
              onMouseEnter={() => onHover(d)}
            >
              {Number(d.slice(8))}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function DateRangePicker({
  mode = "range",
  start = "",
  end = "",
  onChange,
  placeholder,
  required = false,
  disabled = false,
  label,
}) {
  const today = localDate();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({ start, end });
  const [hover, setHover] = useState("");
  // The next tap sets the start ("start") or the end ("end") of the range.
  const [phase, setPhase] = useState("start");
  const [view, setView] = useState(monthStart(start || today));
  // Open on the side with more room when the calendar (~480px) wouldn't fit
  // below the trigger, capped to that room (it scrolls inside if needed).
  const [place, setPlace] = useState({ up: false, room: null });
  const rootRef = useRef(null);

  const show = () => {
    if (disabled) return;
    setDraft({ start, end });
    setView(monthStart(start || today));
    setHover("");
    setPhase("start");
    const r = rootRef.current?.getBoundingClientRect();
    const header = document.querySelector(".header")?.getBoundingClientRect().bottom ?? 0;
    const below = r ? innerHeight - r.bottom - 16 : Infinity;
    const above = r ? r.top - header - 16 : 0;
    setPlace(below < 480 && above > below ? { up: true, room: above } : { up: false, room: below < 480 ? below : null });
    setOpen(true);
  };
  const close = () => setOpen(false);

  // Escape or a tap outside cancels.
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    const onDown = (e) => { if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
  }, [open]);

  const pick = (d) => {
    if (mode === "single") return setDraft({ start: d, end: "" });
    // First tap after opening always starts a new range; the next tap ends
    // it (a tap before the start restarts from there).
    if (phase === "start" || d < draft.start) {
      setDraft({ start: d, end: "" });
      setPhase("end");
    } else {
      setDraft({ start: draft.start, end: d === draft.start ? "" : d });
      setPhase("start");
    }
  };

  const apply = () => {
    onChange({ start: draft.start, end: mode === "range" ? draft.end : "" });
    close();
  };

  const text = start
    ? mode === "range" && end && end !== start ? `${fmt(start)} → ${fmt(end)}` : fmt(start)
    : "";
  const hint = placeholder ?? (mode === "range" ? "Pick a date or range" : "Pick a date");
  const draftText =
    mode === "single"
      ? draft.start ? formatDate(draft.start) : "No date"
      : draft.start
        ? draft.end ? `${fmt(draft.start)} → ${fmt(draft.end)}` : `${fmt(draft.start)} → pick an end date, or Apply for one day`
        : "Pick a start date";

  return (
    <div className="drp" ref={rootRef}>
      <button
        type="button"
        className={`drp-trigger ${text ? "" : "is-empty"}`}
        onClick={() => (open ? close() : show())}
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={label ? `${label}: ${text || "none"}` : undefined}
      >
        <Icon name="calendar" size={18} />
        <span className="drp-text">{text || hint}</span>
      </button>

      {open && (
        <>
          <div className="drp-backdrop" onClick={close} />
          <div className={`drp-pop${place.up ? " up" : ""}`} style={place.room ? { "--drp-room": `${Math.max(place.room, 260)}px` } : undefined} role="dialog" aria-label={label || "Choose dates"}>
            <div className="drp-head">
              <span className="drp-draft">{draftText}</span>
            </div>

            <div className="drp-presets">
              {presets(mode, today).map((p) => (
                <button key={p.label} type="button" className="chip" onClick={() => {
                  setDraft({ start: p.start, end: p.end ?? "" });
                  setPhase("start");
                  setView(monthStart(p.start));
                }}>
                  {p.label}
                </button>
              ))}
            </div>

            <div className="drp-nav">
              <button type="button" className="icon-btn" aria-label="Previous month" onClick={() => setView((v) => addMonths(v, -1))}>
                <Icon name="left" size={18} />
              </button>
              <span className="drp-month-label">{monthLabel(view)}</span>
              <span className="drp-month-label second">{monthLabel(addMonths(view, 1))}</span>
              <button type="button" className="icon-btn" aria-label="Next month" onClick={() => setView((v) => addMonths(v, 1))}>
                <Icon name="right" size={18} />
              </button>
            </div>

            <div className="drp-months">
              <Month first={view} start={draft.start} end={draft.end} hover={mode === "range" && phase === "end" ? hover : ""}
                today={today} onPick={pick} onHover={setHover} />
              <div className="second">
                <Month first={addMonths(view, 1)} start={draft.start} end={draft.end} hover={mode === "range" && phase === "end" ? hover : ""}
                  today={today} onPick={pick} onHover={setHover} />
              </div>
            </div>

            <div className="drp-foot">
              {!required && (
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setDraft({ start: "", end: "" }); setPhase("start"); }}>
                  Clear
                </button>
              )}
              <span className="spacer" />
              <button type="button" className="btn btn-ghost btn-sm" onClick={close}>Cancel</button>
              <button type="button" className="btn btn-primary btn-sm" onClick={apply} disabled={required && !draft.start}>
                Apply
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
