import { useEffect, useRef, useState } from "react";
import Icon from "./Icon";
import PickerInput from "./PickerInput";
import "../styles/time-field.css";

// An optional time ("HH:MM", or "" for none) with a button that clears it.
// Typing a time changes the input at every digit, so a caller that saves
// each change passes settle: onChange is then called once, shortly after
// the last change or when the field is left.
export default function TimeField({ id, value, onChange, settle = false, label }) {
  const [draft, setDraft] = useState(null); // typed, not passed on yet
  const waiting = useRef(null); // { timer, send }
  const input = useRef(null);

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
    if (!settle) return onChange(v);
    clearTimeout(waiting.current?.timer);
    setDraft(v);
    waiting.current = { send: () => { if (v !== value) onChange(v); }, timer: setTimeout(() => last.current(), 900) };
  };
  const shown = draft ?? value;

  return (
    <span className="time-field" ref={input}>
      <PickerInput type="time" id={id} aria-label={label} value={shown} placeholder="No time" onChange={(e) => change(e.target.value)} onBlur={flush} />
      {shown && (
        <button type="button" className="icon-btn" aria-label="Clear the time" title="Clear the time"
          onClick={() => { change(""); flush(); input.current.querySelector("input").focus(); }}>
          <Icon name="close" size={16} />
        </button>
      )}
    </span>
  );
}
