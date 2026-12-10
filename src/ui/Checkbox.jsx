import Icon from "./Icon";

// Round tick button. Stops the click so it doesn't also expand the row.
export default function Checkbox({ checked, onChange, label }) {
  return (
    <button
      type="button"
      className={`check ${checked ? "checked" : ""}`}
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onChange(!checked);
      }}
    >
      {checked && <Icon name="check" size={14} />}
    </button>
  );
}
