import { useEffect, useId, useRef, useState } from "react";
import Icon from "./Icon";
import PickerInput from "./PickerInput";
import "../styles/time-field.css";

// An optional time ("HH:MM", or "" for none) with its label and a button
// that clears it. Typing a time changes the input at every digit, so
// onChange is called once: shortly after the last change, or when the field
// is left. onType is called at once.
export default function TimeField({ value, onChange, onType, label }) {
  const id = useId();
  const [draft, setDraft] = useState(null); // typed, not passed on yet
  const waiting = useRef(null); // { timer, send }
  const root = useRef(null);

  const flush = () => {
    if (!waiting.current) return;
    clearTimeout(waiting.current.timer);
    const { send } = waiting.current;
    waiting.current = null;
    setDraft(null);
    send();
  };
  // Closing the editor right after typing still saves.
  const last = useRef(flush);
  useEffect(() => { last.current = flush; });
  useEffect(() => () => last.current(), []);

  const change = (v) => {
    clearTimeout(waiting.current?.timer);
    setDraft(v);
    onType?.();
    waiting.current = { send: () => { if (v !== value) onChange(v); }, timer: setTimeout(() => last.current(), 900) };
  };
  const shown = draft ?? value;

  return (
    <span className="time-field" ref={root}>
      <label htmlFor={id}>{label}</label>
      <PickerInput type="time" id={id} value={shown} placeholder="No time" onChange={(e) => change(e.target.value)}
        onBlur={flush} onKeyDown={(e) => { if (e.key === "Enter") flush(); }} />
      {shown && (
        <button type="button" className="icon-btn" aria-label={`Clear: ${label}`} title="Clear"
          onClick={() => { change(""); flush(); root.current.querySelector("input").focus(); }}>
          <Icon name="close" size={16} />
        </button>
      )}
    </span>
  );
}
