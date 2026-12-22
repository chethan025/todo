import Icon from "./Icon";
import { useGlassKit } from "../lib/look";

// One choice out of a few, side by side. In the Glass look the choice
// travels as a lens. options: [{ value, label, icon }]
export default function Segmented({ label, options, value, onChange }) {
  const kit = useGlassKit();
  if (kit) {
    return (
      <kit.GlassTabs aria-label={label} value={value} onValueChange={onChange} className="justify-self-start max-w-full" highlightClassName="glass-choice"
        options={options.map((o) => ({ value: o.value, label: o.label, icon: o.icon && <Icon name={o.icon} size={16} /> }))} />
    );
  }
  return (
    <div className="segmented" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} className={value === o.value ? "on" : ""}
          onClick={() => onChange(o.value)}>
          {o.icon && <Icon name={o.icon} size={16} />} {o.label}
        </button>
      ))}
    </div>
  );
}
