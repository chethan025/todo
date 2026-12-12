import { useState } from "react";
import { normalizeTag } from "../lib/tags";
import Icon from "./Icon";

// Tags as removable chips, with a box to add more: Enter or a comma adds
// what you typed; Backspace in an empty box removes the last tag.
// Matching tags from `suggestions` are offered below as you type.
export default function TagInput({ value, onChange, suggestions = [] }) {
  const [text, setText] = useState("");
  const add = (raw) => {
    const tag = normalizeTag(raw);
    if (tag && !value.includes(tag)) onChange([...value, tag]);
    setText("");
  };
  const typed = normalizeTag(text);
  const offered = suggestions
    .filter((s) => !value.includes(s) && (!typed || s.includes(typed)) && s !== typed)
    .slice(0, 8);

  return (
    <div className="tag-field">
      <div className="tag-input" onClick={(e) => e.currentTarget.querySelector("input")?.focus()}>
        {value.map((tag) => (
          <span key={tag} className="todo-tag removable">
            #{tag}
            <button type="button" aria-label={`Remove tag ${tag}`} onClick={() => onChange(value.filter((t) => t !== tag))}>
              <Icon name="close" size={12} />
            </button>
          </span>
        ))}
        <input value={text} aria-label="Add a tag" placeholder={value.length ? "Add tag" : "Add tags, e.g. design"}
          onChange={(e) => {
            const v = e.target.value;
            if (/[,\n]/.test(v)) v.split(/[,\n]/).forEach((part, i, parts) => (i < parts.length - 1 ? add(part) : setText(part)));
            else setText(v);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.isComposing) {
              if (text.trim()) { e.preventDefault(); add(text); }
            } else if (e.key === "Backspace" && !text && value.length) {
              onChange(value.slice(0, -1));
            }
          }}
          onBlur={() => text.trim() && add(text)} />
      </div>
      {offered.length > 0 && (
        <div className="tag-suggestions" aria-label="Existing tags">
          {offered.map((s) => (
            <button key={s} type="button" className="todo-tag suggestion" onMouseDown={(e) => e.preventDefault()} onClick={() => add(s)}>
              #{s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
