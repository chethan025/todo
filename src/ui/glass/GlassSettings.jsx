import { useId, useRef } from "react";
import { updateProfile } from "../../lib/api";
import { GLASS_DEFAULTS, setGlass, useGlass } from "../../lib/glassFx";
import { useGlassKit } from "../../lib/look";
import { WALLS, isHex, setWall, spread, useAccents, wallPick } from "../../lib/accent";
import Icon from "../Icon";
import Modal from "../Modal";
import useGlassColors from "./useGlassColors";
import { PICTURES, pictureUrl } from "./wall";

// The Glass look's own settings, in a dialog opened from its card in
// Settings: the background picture, its colours and the glass itself.
// Changes show at once. The colours are saved on your profile; the rest is
// kept in this browser.

function Slider({ label, unit, min, max, value, onChange }) {
  const kit = useGlassKit();
  const { fill } = useGlassColors();
  const id = useId();
  if (kit) return <kit.RangeSlider label={`${label} (${unit})`} min={min} max={max} value={value} color={fill} size="sm" onChange={onChange} />;
  return (
    <div className="glass-slider">
      <label htmlFor={id}>{label}</label>
      <output htmlFor={id}>{value}{unit}</output>
      <input id={id} type="range" min={min} max={max} step={1} value={value} aria-valuetext={`${value}${unit}`}
        style={{ "--fill": `${((value - min) / (max - min)) * 100}%` }} onChange={(e) => onChange(+e.target.value)} />
    </div>
  );
}

function Picture() {
  const { wall, soft } = useGlass();
  const colors = useGlassColors().wall;
  return (
    <section className="glass-group" data-kit="">
      <h3 className="glass-group-title">Picture</h3>
      <div className="wall-pictures" role="group" aria-label="Picture">
        {PICTURES.map((p) => (
          <button key={p.value} type="button" aria-pressed={wall === p.value} className={`wall-picture ${wall === p.value ? "on" : ""}`}
            onClick={() => setGlass({ wall: p.value })}>
            <img src={pictureUrl(p.value, colors, { width: 1500, height: 1000 })} alt="" />
            <span>{p.label}</span>
          </button>
        ))}
      </div>
      {wall !== "plain" && <Slider label="Blur" unit="%" min={0} max={100} value={soft} onChange={(value) => setGlass({ soft: value })} />}
    </section>
  );
}

// The picture's colours. They follow the accent, or
// are three of their own: a ready-made mix, or one you pick.
const WALL_PARTS = ["Sky", "Middle", "Glow"];
const blend = (colors) => ({ "--sw": `linear-gradient(135deg, ${colors.join(", ")})` });
function WallColors({ profile, userId }) {
  const picks = useAccents();
  const current = wallPick(picks);
  const auto = isHex(picks.glass) ? spread(picks.glass) : WALLS[0].colors;
  const shown = current ?? auto;
  const timer = useRef(0);

  // Shows at once; saved once you stop, as a colour picker sends a change
  // for every step of a drag.
  const save = (colors) => {
    const all = setWall(colors);
    if (!profile.data || !("accents" in profile.data)) return;
    profile.setData((p) => (p ? { ...p, accents: all } : p));
    clearTimeout(timer.current);
    timer.current = setTimeout(() => updateProfile(userId, { accents: all }), 500);
  };

  return (
    <div className="wall-colors">
      <div className="wall-options" role="group" aria-label="Ready-made colours">
        {[{ label: "Match accent", colors: null }, ...WALLS].map((w) => {
          const on = w.colors ? current?.join() === w.colors.join() : !current;
          return (
            <button key={w.label} type="button" aria-pressed={on} className={`accent-option ${on ? "on" : ""}`} onClick={() => save(w.colors)}>
              <span className="accent-swatch" style={blend(w.colors ?? auto)} aria-hidden="true" />
              <span>{w.label}</span>
              {on && <Icon name="check" size={14} />}
            </button>
          );
        })}
      </div>
      <div className="wall-custom" role="group" aria-label="Your own colours">
        {WALL_PARTS.map((part, i) => (
          <label key={part}>
            <input type="color" value={shown[i]} onChange={(e) => save(shown.map((c, n) => (n === i ? e.target.value : c)))} />
            <span>{part}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

// Sliders for the window glass and for cards and sections.
const GLASS_SLIDERS = [
  { key: "opacity", label: "Opacity", unit: "%", min: 0, max: 100 },
  { key: "blur", label: "Blur", unit: "px", min: 0, max: 64 },
  { key: "bright", label: "Brightness", unit: "%", min: 50, max: 150 },
];
const GLASS_GROUPS = [
  { group: "win", title: "Window glass", hint: "Sidebar, widgets and dialogs" },
  { group: "card", title: "Cards and sections", hint: "Task lists, project blocks and panels" },
];
function GlassSliders({ group, title, hint }) {
  const values = useGlass()[group];
  const defaults = GLASS_DEFAULTS[group];
  const changed = GLASS_SLIDERS.some(({ key }) => values[key] !== defaults[key]);
  return (
    <section className="glass-group" data-kit="" aria-label={title}>
      <div className="glass-group-title">
        <span><h3>{title}</h3><span className="muted small">{hint}</span></span>
        <button type="button" className="btn btn-ghost btn-sm" disabled={!changed}
          onClick={() => setGlass({ [group]: defaults })}>Reset</button>
      </div>
      {GLASS_SLIDERS.map(({ key, ...s }) => (
        <Slider key={key} {...s} value={values[key]} onChange={(value) => setGlass({ [group]: { [key]: value } })} />
      ))}
    </section>
  );
}

export default function GlassSettings({ profile, userId, onClose }) {
  return (
    <Modal title="Glass" className="glass-settings" onClose={onClose}>
      <Picture />
      <section className="glass-group">
        <h3 className="glass-group-title">Colours</h3>
        <WallColors profile={profile} userId={userId} />
      </section>
      {GLASS_GROUPS.map((g) => <GlassSliders key={g.group} {...g} />)}
    </Modal>
  );
}
