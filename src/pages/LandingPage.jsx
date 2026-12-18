import { useState } from "react";
import { requestInvitation } from "../lib/api";
import Icon from "../ui/Icon";

// What signed-out visitors see: what the app does, a way to sign in, and a
// form to ask for an invitation (the app is invite-only).

const FEATURES = [
  { icon: "dashboard", title: "One calm dashboard", text: "Today's tasks, overdue ones and your routines in one place, with countdowns to the days that matter." },
  { icon: "folder", title: "Projects your way", text: "A list, a Kanban board and notes for every project, with workflow statuses from Planning to Launched." },
  { icon: "calendar", title: "Start → due dates", text: "Give a task one span from its start to its due date and see it on every day in between." },
  { icon: "daily", title: "Daily routines", text: "Recurring routines with times and notes; ticks reset each morning and history keeps the score." },
  { icon: "checklist", title: "Rich descriptions", text: "Checklists, headings, links and code blocks, with a progress bar as you tick things off." },
  { icon: "undo", title: "Undo anything", text: "Every change can be undone and redone, so it's safe to move fast." },
];

const EMPTY = { name: "", email: "", message: "", website: "" };

function InviteForm() {
  const [f, setF] = useState(EMPTY);
  const [state, setState] = useState("idle"); // idle | sending | sent | duplicate | error
  const set = (key) => (e) => setF((s) => ({ ...s, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (state === "sending") return;
    // "website" is a hidden field only bots fill in: pretend it worked.
    if (f.website) { setState("sent"); return; }
    setState("sending");
    setState(await requestInvitation(f));
  };

  if (state === "sent" || state === "duplicate") {
    return (
      <div className="invite-done" role="status">
        <span className="invite-done-icon"><Icon name="check" size={22} /></span>
        <h3>{state === "sent" ? "Request sent" : "You're already on the list"}</h3>
        <p className="muted">
          {state === "sent"
            ? "Thanks! We'll email you an invitation as soon as there's room."
            : "There's already a request for this address. We'll be in touch soon."}
        </p>
        <button type="button" className="link-btn" onClick={() => { setF(EMPTY); setState("idle"); }}>Send another request</button>
      </div>
    );
  }

  return (
    <form className="form" onSubmit={submit}>
      <label className="field">Name
        <input value={f.name} onChange={set("name")} autoComplete="name" maxLength={100} required />
      </label>
      <label className="field">Email
        <input type="email" value={f.email} onChange={set("email")} autoComplete="email" maxLength={254} required />
      </label>
      <label className="field"><span>What would you use it for? <span className="optional">optional</span></span>
        <textarea rows={3} value={f.message} onChange={set("message")} maxLength={1000} />
      </label>
      <label className="invite-trap" aria-hidden="true">Website
        <input tabIndex={-1} autoComplete="off" value={f.website} onChange={set("website")} />
      </label>
      {state === "error" && <p className="auth-error" role="alert">Couldn't send your request. Please try again.</p>}
      <button className="btn btn-primary btn-block" disabled={state === "sending"}>
        {state === "sending" ? "Sending…" : "Request an invitation"}
      </button>
    </form>
  );
}

export default function LandingPage() {
  return (
    <div className="landing">
      <header className="landing-head">
        <span className="logo-mark landing-logo" aria-label="todo"><span className="logo-hash">#</span>todo</span>
        <a className="btn btn-ghost btn-sm" href="#/signin">Sign in</a>
      </header>

      <main>
        <section className="landing-hero">
          <p className="landing-kicker"><Icon name="sparkle" size={15} /> Invite-only, for now</p>
          <h1>Plan the day. Ship the project.{" "}<br />Keep the routine.</h1>
          <p className="landing-lead">
            #todo brings your tasks, projects, routines and countdowns together in one quiet,
            fast app that works on your phone and your desk.
          </p>
          <div className="landing-ctas">
            <a className="btn btn-primary" href="#invite">Request an invitation <Icon name="arrow" size={16} /></a>
            <a className="btn btn-ghost" href="#/signin">I have an account</a>
          </div>
        </section>

        <section className="landing-features" aria-label="Features">
          {FEATURES.map((x) => (
            <div key={x.title} className="card landing-feature">
              <span className="landing-feature-icon"><Icon name={x.icon} size={20} /></span>
              <h2>{x.title}</h2>
              <p className="muted">{x.text}</p>
            </div>
          ))}
        </section>

        <section className="landing-invite" id="invite" aria-labelledby="invite-title">
          <div className="landing-invite-copy">
            <h2 id="invite-title">Request an invitation</h2>
            <p className="muted">
              We're letting people in a few at a time. Leave your name and email and we'll send you an
              invitation to set up your account.
            </p>
          </div>
          <div className="card landing-invite-card"><InviteForm /></div>
        </section>
      </main>

      <footer className="landing-foot muted small">
        <span>#todo</span>
        <a className="link" href="#/signin">Sign in</a>
      </footer>
    </div>
  );
}
