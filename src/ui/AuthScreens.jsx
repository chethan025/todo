import { useState } from "react";
import { supabase, authLink } from "../lib/supabase";
import { updateProfile } from "../lib/api";
import Logo from "./Logo";

// Sign-in is invite-only: accounts are created from Supabase → Authentication
// → Users → Invite user. The invite email opens SetPassword; so does a
// password-reset email.

function AuthCard({ title, sub, children }) {
  return (
    <div className="auth">
      <div className="card auth-card">
        <Logo />
        <div>
          <h1 className="auth-title">{title}</h1>
          {sub && <p className="muted">{sub}</p>}
        </div>
        {children}
      </div>
    </div>
  );
}

export function SignIn() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(authLink.error ? `${authLink.error}. Ask for a new link.` : null);
  const [notice, setNotice] = useState(null);
  const [forgot, setForgot] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    if (forgot) {
      const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin });
      if (err) setError(err.message);
      else setNotice("If that address has an account, a link to set a new password is on its way.");
    } else {
      const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (err) setError(err.message === "Invalid login credentials" ? "Wrong email or password." : err.message);
      else if (window.location.hash.startsWith("#/signin")) window.location.hash = "#/dashboard";
    }
    setBusy(false);
  };

  return (
    <AuthCard title={forgot ? "Reset your password" : "Sign in"}
      sub={forgot ? "We'll email you a link to set a new password." : "This app is invite-only. Use the email address you were invited with."}>
      <form className="form" onSubmit={submit}>
        <label className="field">Email
          <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
        </label>
        {!forgot && (
          <label className="field">Password
            <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </label>
        )}
        {error && <p className="auth-error" role="alert">{error}</p>}
        {notice && <p className="auth-notice" role="status">{notice}</p>}
        <button className="btn btn-primary btn-block" disabled={busy}>
          {busy ? "Please wait…" : forgot ? "Send reset link" : "Sign in"}
        </button>
      </form>
      <button type="button" className="link-btn auth-switch" onClick={() => { setForgot(!forgot); setError(null); setNotice(null); }}>
        {forgot ? "Back to sign in" : "Forgot your password?"}
      </button>
      {!forgot && (
        <p className="muted small auth-invite">
          No account yet? <a className="link" href="#/">Request an invitation</a>
        </p>
      )}
    </AuthCard>
  );
}

export function SetPassword({ session, onDone }) {
  const invited = authLink.type === "invite";
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (password.length < 8) return setError("Use at least 8 characters.");
    if (password !== confirm) return setError("The passwords don't match.");
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.auth.updateUser({ password });
    if (err) {
      setError(err.message);
      setBusy(false);
      return;
    }
    if (invited && name.trim()) await updateProfile(session.user.id, { display_name: name.trim() });
    onDone();
  };

  return (
    <AuthCard title={invited ? "Welcome! Set up your account" : "Set a new password"} sub={session.user.email}>
      <form className="form" onSubmit={submit}>
        {invited && (
          <label className="field">Your name
            <input autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Shown on your dashboard" autoFocus />
          </label>
        )}
        <label className="field">New password
          <input type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required autoFocus={!invited} />
        </label>
        <label className="field">Confirm password
          <input type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
        </label>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? "Saving…" : "Save and continue"}</button>
      </form>
    </AuthCard>
  );
}
