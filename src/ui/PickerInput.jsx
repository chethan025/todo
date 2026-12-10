// A date or time input that behaves the same on iPhone Safari as elsewhere:
// it fits its column, and an empty one shows a hint (Safari shows nothing).
export default function PickerInput({ type = "date", value, placeholder, ...props }) {
  const hint = placeholder ?? (type === "time" ? "Pick a time" : "Pick a date");
  return (
    <span className={`picker ${value ? "" : "is-empty"} ${props.disabled ? "is-disabled" : ""}`}>
      <input type={type} value={value} {...props} />
      {!value && <span className="picker-hint" aria-hidden="true">{hint}</span>}
    </span>
  );
}
