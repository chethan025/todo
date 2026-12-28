import { useState } from "react";
import useLoader from "../hooks/useLoader";
import { addEventType, deleteEventType, loadEventTypes, updateEventType } from "../lib/api";
import {
  AMOUNTS, ANIMATIONS, CARDS, NEW_TYPE, PLAYS, TYPE_COLORS, TYPE_ICONS,
  animationLabel, setEventMotion, typeColor, typeFields, typeIcon, typeLook, useEventMotion,
} from "../lib/eventTypes";
import EventMotion from "./EventMotion";
import Icon from "./Icon";
import Modal from "./Modal";
import LoadFailed from "./LoadFailed";
import Skeleton from "./Skeleton";

function TypeRow({ type, children }) {
  return (
    <li>
      <span className="type-icon" style={{ "--et": typeColor(type) }}><Icon name={typeIcon(type)} size={18} /></span>
      <span className="type-main">
        <strong>{type.name}</strong>
        <span className="muted small">{type.animation === "none" ? "No animation" : animationLabel(type)}</span>
      </span>
      {children}
    </li>
  );
}

function Chips({ label, options, value, onChange }) {
  return (
    <div className="field"><span>{label}</span>
      <div className="choice-row" role="radiogroup" aria-label={label}>
        {options.map((o) => (
          <button key={o.value} type="button" role="radio" aria-checked={value === o.value}
            className={`chip ${value === o.value ? "on" : ""}`} onClick={() => onChange(o.value)}>{o.label}</button>
        ))}
      </div>
    </div>
  );
}

// One type's settings, with a card that shows them as they change.
function TypeForm({ initial, submitLabel, onSubmit, onCancel, onDelete }) {
  const [f, setF] = useState(() => typeFields(initial));
  const [saving, setSaving] = useState(false);
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v }));
  const valid = Boolean(f.name.trim());
  const look = typeLook(f);
  const moves = f.animation !== "none";

  return (
    <form className="form" onSubmit={async (e) => {
      e.preventDefault();
      if (!valid || saving) return;
      setSaving(true);
      const ok = await onSubmit({ ...f, name: f.name.trim() });
      if (!ok) setSaving(false);
    }}>
      <div className={`type-preview ${look.className}`} style={look.style} aria-hidden="true">
        {moves && <EventMotion animation={f.animation} amount={f.amount} />}
        <span className="type-icon"><Icon name={typeIcon(f)} size={18} /></span>
        <span className="type-main"><strong>{f.name.trim() || "Your event"}</strong><span className="muted small">How its card looks</span></span>
      </div>
      <label className="field">Name
        <input value={f.name} maxLength={40} onChange={(e) => set("name")(e.target.value)} placeholder="e.g. Game night" autoFocus />
      </label>
      <div className="field"><span>Colour</span>
        <div className="swatches" role="radiogroup" aria-label="Colour">
          {TYPE_COLORS.map((c) => (
            <button key={c.value} type="button" role="radio" aria-checked={f.color === c.value} aria-label={c.label} title={c.label}
              className={`swatch ${f.color === c.value ? "on" : ""}`} style={{ "--pc": c.hex }} onClick={() => set("color")(c.value)}>
              {f.color === c.value && <Icon name="check" size={14} />}
            </button>
          ))}
        </div>
      </div>
      <div className="field"><span>Icon</span>
        <div className="icon-choices" role="radiogroup" aria-label="Icon">
          {TYPE_ICONS.map((name) => (
            <button key={name} type="button" role="radio" aria-checked={f.icon === name} aria-label={name} title={name}
              className={`icon-choice ${f.icon === name ? "on" : ""}`} style={{ "--pc": typeColor(f) }} onClick={() => set("icon")(name)}>
              <Icon name={name} size={18} />
            </button>
          ))}
        </div>
      </div>
      <Chips label="Card" options={CARDS} value={f.card} onChange={set("card")} />
      <Chips label="Animation" options={ANIMATIONS} value={f.animation} onChange={set("animation")} />
      {moves && <Chips label="How much" options={AMOUNTS} value={f.amount} onChange={set("amount")} />}
      {moves && <Chips label="Plays" options={PLAYS} value={f.plays} onChange={set("plays")} />}
      <div className="form-foot">
        {!valid && <p className="form-hint">Add a name to save.</p>}
        <div className="actions">
          {onDelete && (
            <button type="button" className="btn btn-danger-solid actions-start" onClick={onDelete}><Icon name="trash" size={16} /> Delete</button>
          )}
          <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>
          <button className="btn btn-primary" disabled={!valid || saving}>{submitLabel}</button>
        </div>
      </div>
    </form>
  );
}

// Your event types and the app's own. The app's can't be changed: "Copy"
// starts one of yours from it. onChanged: the events' cards need a reload.
export default function EventTypes({ onChanged, onClose }) {
  const types = useLoader(loadEventTypes, "event-types");
  const motion = useEventMotion();
  const [form, setForm] = useState(null); // { id (null: a new one), initial }
  const mine = (types.data ?? []).filter((t) => t.user_id);
  const builtIn = (types.data ?? []).filter((t) => !t.user_id);
  const after = (ok) => {
    if (ok) { types.reload(); onChanged(); setForm(null); }
    return ok;
  };

  if (form) {
    return (
      <Modal key="form" title={form.id ? "Edit event type" : "New event type"} onClose={() => setForm(null)}>
        <TypeForm initial={form.initial} submitLabel={form.id ? "Save" : "Add type"} onCancel={() => setForm(null)}
          onSubmit={async (v) => after(await (form.id ? updateEventType(form.id, v) : addEventType(v)))}
          onDelete={form.id && (async () => after(await deleteEventType(form.id)))} />
      </Modal>
    );
  }
  return (
    <Modal key="list" title="Event types" onClose={onClose}>
      <div className="type-manager">
        <label className="check-field">
          <input type="checkbox" checked={motion} onChange={(e) => setEventMotion(e.target.checked)} />
          <span>
            Play animations on event cards
            <span className="muted small">On this device.</span>
          </span>
        </label>
        <section aria-labelledby="types-mine">
          <h3 id="types-mine">Yours</h3>
          {types.loading ? <Skeleton rows={1} /> : types.failed ? <LoadFailed loader={types} /> : mine.length === 0
            ? <p className="muted small">None yet. Make one, or copy one from below and change it.</p>
            : (
              <ul className="type-list">
                {mine.map((t) => (
                  <TypeRow key={t.id} type={t}>
                    <button type="button" className="btn btn-ghost btn-sm" aria-label={`Edit ${t.name}`} onClick={() => setForm({ id: t.id, initial: t })}>
                      <Icon name="edit" size={15} /> Edit
                    </button>
                  </TypeRow>
                ))}
              </ul>
            )}
          <div className="actions">
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setForm({ id: null, initial: NEW_TYPE })}>
              <Icon name="plus" size={16} /> New type
            </button>
          </div>
        </section>
        <section aria-labelledby="types-app">
          <h3 id="types-app">Built in</h3>
          {types.loading ? <Skeleton rows={3} /> : (
            <ul className="type-list">
              {builtIn.map((t) => (
                <TypeRow key={t.id} type={t}>
                  <button type="button" className="btn btn-ghost btn-sm" aria-label={`Copy ${t.name}`}
                    onClick={() => setForm({ id: null, initial: { ...t, name: `My ${t.name.toLowerCase()}` } })}>Copy</button>
                </TypeRow>
              ))}
            </ul>
          )}
        </section>
      </div>
    </Modal>
  );
}
