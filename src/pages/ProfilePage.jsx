import { useEffect, useId, useRef, useState } from "react";
import useLoader from "../hooks/useLoader";
import { loadProfile, updateProfile } from "../lib/api";
import { supabase } from "../lib/supabase";
import { clearUndo, dataChanged } from "../lib/undo";
import { themePreference, setTheme } from "../lib/theme";
import useLook, { GLASS_DEFAULTS, LOOKS, setGlass, setLook, useGlass, useGlassKit } from "../lib/look";
import { ACCENTS, WALLS, isHex, setAccent, setWall, spread, useAccents, wallPick } from "../lib/accent";
import "../styles/look-picker.css";
import Skeleton from "../ui/Skeleton";
import Icon from "../ui/Icon";
import Segmented from "../ui/Segmented";
import useGlassColors from "../ui/glass/useGlassColors";
import Avatar from "../ui/Avatar";

// Your profile (the profiles table): name, bio and the quotes shown on the
// dashboard. Also the theme and its accent colour, a new password and
// signing out (the page is called Settings in the navigation).

function ProfileForm({ profile, userId }) {
  const [name, setName] = useState(profile.display_name ?? "");
  const [bio, setBio] = useState(profile.bio ?? "");
  const [quotes, setQuotes] = useState((profile.quotes ?? []).join("\n"));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    const ok = await updateProfile(userId, {
      display_name: name.trim() || null,
      bio: bio.trim() || null,
      quotes: quotes.split("\n").map((q) => q.trim()).filter(Boolean),
    });
    setSaving(false);
    if (ok) {
      setSaved(true);
      dataChanged(); // the header and dashboard show the new name
    }
  };

  return (
    <form className="form" onSubmit={submit} onChange={() => setSaved(false)}>
      <label className="field">Name
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Shown in your greeting" autoComplete="name" />
      </label>
      <label className="field">Bio
        <textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="A line or two about you" />
      </label>
      <label className="field">Quotes <span className="muted small">one per line; the dashboard shows a different one each day</span>
        <textarea rows={5} value={quotes} onChange={(e) => setQuotes(e.target.value)} placeholder="Add a quote" />
      </label>
      <div className="actions">
        {saved && <span className="muted small saved-note"><Icon name="check" size={15} /> Saved</span>}
        <button className="btn btn-primary" disabled={saving}>{saving ? "Saving…" : "Save profile"}</button>
      </div>
    </form>
  );
}

function PasswordForm() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (password.length < 8) return setMsg({ error: true, text: "Use at least 8 characters." });
    if (password !== confirm) return setMsg({ error: true, text: "The passwords don't match." });
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) setMsg({ error: true, text: error.message });
    else { setMsg({ text: "Password changed." }); setPassword(""); setConfirm(""); }
  };
  return (
    <form className="form" onSubmit={submit}>
      <label className="field">New password
        <input type="password" autoComplete="new-password" value={password} onChange={(e) => { setPassword(e.target.value); setMsg(null); }} />
      </label>
      <label className="field">Confirm password
        <input type="password" autoComplete="new-password" value={confirm} onChange={(e) => { setConfirm(e.target.value); setMsg(null); }} />
      </label>
      {msg && <p className={msg.error ? "auth-error" : "auth-notice"} role={msg.error ? "alert" : "status"}>{msg.text}</p>}
      <div className="actions"><button className="btn btn-ghost" disabled={busy || !password}>Change password</button></div>
    </form>
  );
}

function ThemeChoice() {
  const [theme, setState] = useState(themePreference);
  useEffect(() => {
    const sync = () => setState(themePreference());
    window.addEventListener("app:theme", sync);
    return () => window.removeEventListener("app:theme", sync);
  }, []);
  return (
    <Segmented label="Light or dark" value={theme} onChange={(value) => { setTheme(value); setState(value); }}
      options={[
        { value: "system", icon: "monitor", label: "Device" },
        { value: "dark", icon: "moon", label: "Dark" },
        { value: "light", icon: "sun", label: "Light" },
      ]} />
  );
}

// Glass only: the glass effect settings, in a dropdown under the Glass
// card. Sliders for the window glass and for cards and sections, and the
// desktop picture. Changes show at once and are kept in this browser.
const GLASS_SLIDERS = [
  { key: "opacity", label: "Opacity", unit: "%", min: 0, max: 100, show: (v) => `${v}%` },
  { key: "blur", label: "Blur", unit: "px", min: 0, max: 64, show: (v) => `${v}px` },
  { key: "bright", label: "Brightness", unit: "%", min: 50, max: 150, show: (v) => `${v}%` },
];
const GLASS_GROUPS = [
  { group: "win", title: "Window glass", hint: "Sidebar, widgets and dialogs" },
  { group: "card", title: "Cards and sections", hint: "Task lists, project blocks and panels" },
];
function GlassSliders({ group, title, hint }) {
  const kit = useGlassKit();
  const { fill } = useGlassColors();
  const values = useGlass()[group];
  const defaults = GLASS_DEFAULTS[group];
  const changed = GLASS_SLIDERS.some(({ key }) => values[key] !== defaults[key]);
  const id = useId();
  return (
    <fieldset className="glass-effect-group" data-kit="">
      <legend className="glass-effect-title">
        <span>{title}<span className="muted small">{hint}</span></span>
        <button type="button" className="btn btn-ghost btn-sm" disabled={!changed}
          onClick={() => setGlass({ [group]: defaults })}>Reset</button>
      </legend>
      {GLASS_SLIDERS.map(({ key, label, unit, min, max, show }) => (kit ? (
        <kit.RangeSlider key={key} label={`${label} (${unit})`} min={min} max={max} value={values[key]} color={fill} size="sm"
          onChange={(value) => setGlass({ [group]: { [key]: value } })} />
      ) : (
        <div className="glass-slider" key={key}>
          <label htmlFor={`${id}-${key}`}>{label}</label>
          <output htmlFor={`${id}-${key}`}>{show(values[key])}</output>
          <input id={`${id}-${key}`} type="range" min={min} max={max} step={1} value={values[key]}
            aria-valuetext={show(values[key])}
            style={{ "--fill": `${((values[key] - min) / (max - min)) * 100}%` }}
            onChange={(e) => setGlass({ [group]: { [key]: +e.target.value } })} />
        </div>
      )))}
    </fieldset>
  );
}
function GlassEffect() {
  const { wall } = useGlass();
  return (
    <details className="glass-effect">
      <summary>
        <Icon name="settings" size={16} /> Glass effect
        <Icon name="down" size={14} />
      </summary>
      <div className="glass-effect-rows">
        {GLASS_GROUPS.map((g) => <GlassSliders key={g.group} {...g} />)}
        <div className="glass-effect-group">
          <span className="glass-effect-title">Desktop picture</span>
          <Segmented label="Desktop picture" value={wall} onChange={(value) => setGlass({ wall: value })}
            options={[{ value: "dusk", label: "Hills" }, { value: "plain", label: "Plain" }]} />
        </div>
      </div>
    </details>
  );
}

// The app's look (lib/look.js): a card per theme with a small drawing of
// it. Arrow keys move between them, like other radio groups. The pick shows
// at once and is saved on your profile so other devices use it too.
function LookChoice({ profile, userId }) {
  const look = useLook();
  const pick = (value) => {
    if (value === look) return;
    setLook(value);
    profile.setData((p) => (p ? { ...p, look: value } : p));
    updateProfile(userId, { look: value });
  };
  const onKey = (e) => {
    if (!e.target.closest("[data-look-option]")) return;
    const i = LOOKS.findIndex((l) => l.value === look);
    const step = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = LOOKS[(i + step + LOOKS.length) % LOOKS.length].value;
    pick(next);
    e.currentTarget.querySelector(`[data-look-option="${next}"]`)?.focus();
  };
  return (
    <div className="look-options" role="radiogroup" aria-label="Theme" onKeyDown={onKey}>
      {LOOKS.map((l) => (
        <button key={l.value} type="button" role="radio" data-look-option={l.value}
          aria-checked={look === l.value} tabIndex={look === l.value ? 0 : -1}
          className={`look-option ${look === l.value ? "on" : ""}`} onClick={() => pick(l.value)}>
          <span className={`look-preview look-preview-${l.value}`} aria-hidden="true">
            <span className="lp-bar" /><span className="lp-page"><span /><span /><span /></span>
          </span>
          <span className="look-text">
            <strong>{l.label}{look === l.value && <Icon name="check" size={14} />}</strong>
            <span className="muted small">{l.text}</span>
          </span>
        </button>
      )).flatMap((card, n) => (LOOKS[n].value === "glass" && look === "glass" ? [card, <GlassEffect key="glass-effect" />] : [card]))}
    </div>
  );
}

// The accent colour of the current look: a dropdown with the look's own
// colour, a few that suit it, and any colour you like.
function AccentChoice({ profile, userId }) {
  const look = useLook();
  const picks = useAccents();
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const id = useId();
  const options = ACCENTS[look];
  const current = isHex(picks[look]) ? picks[look] : null;
  const known = options.find((o) => o.value === current);
  const label = known ? known.label : "Custom";
  const swatch = (o) => o.value ?? o.hex;

  // Saved on the profile too, once the profiles table has the column.
  const save = (hex) => {
    const all = setAccent(look, hex);
    if (profile.data && "accents" in profile.data) {
      profile.setData((p) => (p ? { ...p, accents: all } : p));
      updateProfile(userId, { accents: all });
    }
  };

  useEffect(() => {
    if (!open) return;
    const away = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === "Escape") { setOpen(false); box.current?.querySelector(".accent-trigger")?.focus(); } };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); };
  }, [open]);

  return (
    <div className="accent-choice" ref={box}>
      <button type="button" className="accent-trigger" aria-expanded={open} aria-controls={id}
        onClick={() => setOpen((o) => !o)}>
        <span className="accent-swatch" style={{ "--sw": current ?? options[0].hex }} aria-hidden="true" />
        <span className="accent-name">{label}{!current && <span className="muted"> (theme colour)</span>}</span>
        <Icon name="down" size={14} />
      </button>
      {open && (
        <div className="accent-menu" id={id}>
          <div className="accent-options" role="radiogroup" aria-label="Accent colour">
            {options.map((o) => (
              <button key={o.label} type="button" role="radio" aria-checked={o.value === current}
                className={`accent-option ${o.value === current ? "on" : ""}`}
                onClick={() => { save(o.value); setOpen(false); }}>
                <span className="accent-swatch" style={{ "--sw": swatch(o) }} aria-hidden="true" />
                <span>{o.label}</span>
                {o.value === current && <Icon name="check" size={14} />}
              </button>
            ))}
          </div>
          <label className="accent-custom">
            <input type="color" value={current ?? options[0].hex}
              onChange={(e) => save(e.target.value)} />
            <span>Custom colour…</span>
            {current && !known && <span className="muted small">{current}</span>}
          </label>
        </div>
      )}
    </div>
  );
}

// Glass only: the colours of the hills picture. They follow the accent, or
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

export default function ProfilePage({ user }) {
  const profile = useLoader(() => loadProfile(user.id), `profile-${user.id}`);
  const p = profile.data;
  const look = useLook();

  return (
    <div className="page profile-page">
      <div className="page-head profile-head">
        <Avatar profile={p} email={user.email} size={64} />
        <div>
          <p className="eyebrow">Your account</p>
          <h1>{p?.display_name || "Profile"}</h1>
          <p className="muted">{user.email}</p>
          {p?.bio && <p className="profile-bio">{p.bio}</p>}
        </div>
      </div>

      <div className="grid-main">
        <section className="card">
          <h2>Profile</h2>
          {/* key: refill the form once the profile has loaded */}
          {profile.loading || !p ? <Skeleton rows={3} /> : <ProfileForm key={p.id} profile={p} userId={user.id} />}
        </section>
        <div className="side stack">
          <section className="card">
            <h2>Appearance</h2>
            <div className="field-group">
              <h3 className="field-label">Theme</h3>
              <LookChoice profile={profile} userId={user.id} />
            </div>
            <div className="field-group">
              <h3 className="field-label">Accent colour</h3>
              <AccentChoice profile={profile} userId={user.id} />
              <p className="muted small">Each theme keeps its own colour. Text in it stays readable in light and dark.</p>
            </div>
            {look === "glass" && (
              <div className="field-group">
                <h3 className="field-label">Hills colours</h3>
                <WallColors profile={profile} userId={user.id} />
                <p className="muted small">Pick a mix, or set the sky, middle and glow yourself. Light and dark each use their own shades of them.</p>
              </div>
            )}
            <div className="field-group">
              <h3 className="field-label">Light or dark</h3>
              <ThemeChoice />
            </div>
          </section>
          <section className="card">
            <h2>Password</h2>
            <PasswordForm />
          </section>
          <section className="card">
            <h2>Sign out</h2>
            <p className="muted small">Signed in as {user.email}.</p>
            <button type="button" className="btn btn-danger" onClick={async () => {
              clearUndo();
              await supabase.auth.signOut();
              window.location.hash = "#/dashboard";
            }}>
              <Icon name="logout" size={16} /> Sign out
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
