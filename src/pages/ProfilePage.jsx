import { useEffect, useRef, useState } from "react";
import useLoader from "../hooks/useLoader";
import { loadProfile, updateProfile } from "../lib/api";
import { supabase } from "../lib/supabase";
import { clearUndo, dataChanged } from "../lib/undo";
import { themePreference, setTheme } from "../lib/theme";
import useLook, { LOOKS, setLook, themeOf } from "../lib/look";
import { ACCENTS, isHex, setAccent, useAccents } from "../lib/accent";
import "../styles/look-picker.css";
import Skeleton from "../ui/Skeleton";
import Icon from "../ui/Icon";
import Segmented from "../ui/Segmented";
import GlassSettings from "../ui/glass/GlassSettings";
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
    <form className="form profile-form" onSubmit={submit} onChange={() => setSaved(false)}>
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

// A row of looks to pick from, each with a small drawing. Arrow keys move
// between them, like other radio groups.
function LookCards({ label, options, value, onPick, className = "" }) {
  const onKey = (e) => {
    const i = options.findIndex((o) => o.value === value);
    const step = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = options[(i + step + options.length) % options.length].value;
    onPick(next);
    e.currentTarget.querySelector(`[data-look-option="${next}"]`)?.focus();
  };
  // On phones the row scrolls: keep the one that is on in view.
  const row = useRef(null);
  useEffect(() => {
    const on = row.current?.querySelector(".on");
    if (on) row.current.scrollLeft = on.offsetLeft - row.current.offsetLeft - (row.current.clientWidth - on.offsetWidth) / 2;
  }, [value]);
  return (
    <div ref={row} className={`look-options ${className}`} role="radiogroup" aria-label={label} onKeyDown={onKey}>
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" data-look-option={o.value}
          aria-checked={value === o.value} tabIndex={value === o.value ? 0 : -1}
          className={`look-option ${value === o.value ? "on" : ""}`} onClick={() => onPick(o.value)}>
          <span className={`look-preview look-preview-${o.value}`} aria-hidden="true">
            <span className="lp-bar" /><span className="lp-page"><span /><span /><span /></span>
          </span>
          <strong>{o.label}{value === o.value && <Icon name="check" size={14} />}</strong>
          {className && <span className="muted small">{o.text}</span>}
        </button>
      ))}
    </div>
  );
}

// The app's look (lib/look.js): the themes in a row and, below them, the
// settings of the one that is on: Cozy's kinds, its accent colour, and for
// Glass a dialog with its picture and glass. The pick shows at once and is
// saved on your profile so other devices use it too.
function LookChoice({ profile, userId }) {
  const look = useLook();
  const [editing, setEditing] = useState(false);
  const theme = LOOKS.find((l) => l.value === themeOf(look));
  const pick = (value) => {
    if (value === look) return;
    setLook(value);
    profile.setData((p) => (p ? { ...p, look: value } : p));
    updateProfile(userId, { look: value });
  };
  // A theme with kinds starts on its first one.
  const pickTheme = (value) => {
    if (value !== theme.value) pick(LOOKS.find((l) => l.value === value).kinds?.[0].value ?? value);
  };
  return (
    <>
      <LookCards label="Theme" options={LOOKS} value={theme.value} onPick={pickTheme} />
      <section className="look-panel" aria-labelledby="look-panel-title">
        <div className="look-panel-head">
          <div>
            <h3 id="look-panel-title">{theme.label}</h3>
            <p className="muted small">{theme.text}</p>
          </div>
          {look === "glass" && (
            <button type="button" className="btn btn-ghost btn-sm" aria-haspopup="dialog" onClick={() => setEditing(true)}>
              <Icon name="edit" size={14} /> Picture and glass
            </button>
          )}
        </div>
        {theme.kinds && (
          <div className="field-group">
            <h4 className="field-label">Kind</h4>
            <LookCards label={`Kind of ${theme.label}`} options={theme.kinds} value={look} onPick={pick} className="look-kinds" />
          </div>
        )}
        <div className="field-group">
          <h4 className="field-label">Accent colour</h4>
          <AccentChoice key={look} look={look} profile={profile} userId={userId} />
        </div>
      </section>
      {editing && look === "glass" && <GlassSettings profile={profile} userId={userId} onClose={() => setEditing(false)} />}
    </>
  );
}

// The accent colour of a look: its own colour, a few that suit it, and any
// colour you like.
function AccentChoice({ look, profile, userId }) {
  const picks = useAccents();
  const options = ACCENTS[look];
  const current = isHex(picks[look]) ? picks[look] : null;
  const custom = current && !options.some((o) => o.value === current);

  // Saved on the profile too, once the profiles table has the column.
  const save = (hex) => {
    const all = setAccent(look, hex);
    if (profile.data && "accents" in profile.data) {
      profile.setData((p) => (p ? { ...p, accents: all } : p));
      updateProfile(userId, { accents: all });
    }
  };

  return (
    <div className="accent-options">
      {options.map((o) => (
        <button key={o.label} type="button" aria-pressed={o.value === current}
          className={`accent-option ${o.value === current ? "on" : ""}`} onClick={() => save(o.value)}>
          <span className="accent-swatch" style={{ "--sw": o.value ?? o.hex }} aria-hidden="true" />
          {o.label}
        </button>
      ))}
      <label className={`accent-option accent-custom ${custom ? "on" : ""}`}>
        <input type="color" value={current ?? options[0].hex} onChange={(e) => save(e.target.value)} />
        Custom{custom && <span className="muted small">{current}</span>}
      </label>
    </div>
  );
}

export default function ProfilePage({ user }) {
  const profile = useLoader(() => loadProfile(user.id), `profile-${user.id}`);
  const p = profile.data;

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

      <section className="card">
        <h2>Profile</h2>
        {/* key: refill the form once the profile has loaded */}
        {profile.loading || profile.old || !p ? <Skeleton rows={3} /> : <ProfileForm key={p.id} profile={p} userId={user.id} />}
      </section>

      <section className="card appearance">
        <div className="appearance-head">
          <h2>Appearance</h2>
          <ThemeChoice />
        </div>
        <LookChoice profile={profile} userId={user.id} />
      </section>

      <div className="grid-2">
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
  );
}
