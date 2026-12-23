import { useRef, useState } from "react";
import { requestInvitation } from "../lib/api";
import useLook, { LOOKS, currentLook, setLook, themeOf, warmLook } from "../lib/look";
import { setTheme, useTheme } from "../lib/theme";
import Icon from "../ui/Icon";
import LookCards from "../ui/LookCards";
import "../styles/landing.css";

// What signed-out visitors see: what the app does, a way to sign in, and a
// form to ask for an invitation (the app is invite-only). The page is drawn in
// the theme that's on, and so are its screenshots: public/landing has a set
// for each theme, light and dark, taken by scripts/landing-shots.

// Where the desktop pictures would be too small to read (styles/landing.css).
const SMALL = "(max-width: 560px)";
const shotUrl = (look, theme, name) => `/landing/${themeOf(look)}-${theme}/${name}.png`;

// Sizes in pixels, as scripts/landing-shots makes them.
const SHOTS = {
  today: { size: [1920, 1200], alt: "The Today page: overdue and today's tasks, with countdowns and what's coming up." },
  calendar: { size: [1350, 930], alt: "A week in the calendar, with tasks, routines and events at their hours." },
  projects: { size: [1200, 600], alt: "A project board with Planning, Building and Testing columns." },
  task: { size: [1080, 780], alt: "An open task with its status, dates and a checklist, 3 of 5 done." },
  events: { size: [1320, 645], alt: "Four countdowns in days, hours, minutes and seconds." },
  phone: { size: [780, 1600], alt: "The Today page on a phone, with the pages in a bar at the bottom." },
};

// `small`: another shot to show in its place on a phone.
function Shot({ name, theme, small, eager }) {
  const look = useLook();
  const current = useTheme();
  const { size: [width, height], alt } = SHOTS[name];
  return (
    <picture>
      {small && <source media={SMALL} srcSet={shotUrl(look, theme ?? current, small)} width={SHOTS[small].size[0]} height={SHOTS[small].size[1]} />}
      <img className={`land-shot shot-${name}`} src={shotUrl(look, theme ?? current, name)} alt={alt} width={width} height={height}
        loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} decoding="async" />
    </picture>
  );
}

const ROWS = [
  {
    shot: "calendar", title: "Your whole week, to scale",
    text: "Tasks, routines and events share one calendar, each as long as it really takes. Click a free hour to put something in it.",
  },
  {
    shot: "projects", title: "Completed isn't Launched",
    text: "Every project has a list, a board and notes. Eleven statuses start at Planning and lead to two endings: Completed for chores, Launched for things you ship.",
  },
  {
    shot: "task", title: "A task can hold the whole plan",
    text: "Put checklists, links, headings and code inside it. The bar fills as you tick: blue, then yellow, then green for the last stretch.",
  },
  {
    shot: "events", title: "How long until moving day?",
    text: "Give a date a countdown and it runs to the second, here and on Today. Events keep their own notes too.",
  },
];

const MORE = [
  ["Daily routines", "Ticks reset every morning. Leave a note for tomorrow."],
  ["Start and due dates", "A task shows on every day from its first to its last."],
  ["Reminders", "For the things that don't have a date yet."],
  ["Notes", "Rich text or Markdown, with tags, pins and projects."],
  ["History", "A bar for each day of your week, and how each routine went."],
  ["Search", <>Press <kbd>/</kbd> to look through everything, notes included.</>],
  ["Undo", "Every saved change can go back, and forward again."],
  ["Keyboard", <><kbd>N</kbd> for new, <kbd>X</kbd> to tick, <kbd>?</kbd> for the rest.</>],
  ["Starred projects", "Pin the ones that matter to Today."],
  ["Tags", <>Type <code>#people</code> and see everyone you owe a reply.</>],
  ["Your own colour", "Each theme can be tinted with any colour you like."],
  ["Hidden projects", "There's a way to find them. We won't say it here."],
];

// Putting on a theme: its stylesheet and first screenshot are fetched first,
// then the new page opens in a circle from where you clicked. Picking quickly
// only puts on the last one. `picked` is the choice before it's drawn.
function useThemePick() {
  const look = useLook();
  const [picked, setPicked] = useState(null);
  const latest = useRef(null);
  const busy = useRef(false);

  const pick = async (value, click) => {
    latest.current = value;
    setPicked(value);
    if (busy.current) return;
    busy.current = true;
    while (latest.current !== themeOf(currentLook())) {
      const next = latest.current;
      // Slow connection: change anyway, the picture follows.
      await Promise.race([Promise.all([warmLook(next), warmShot(next)]), new Promise((done) => setTimeout(done, 1500))]);
      if (next === latest.current) {
        try {
          await putOn(LOOKS.find((l) => l.value === next).kinds?.[0].value ?? next, click);
        } catch { // offline: stay as we are
          latest.current = themeOf(currentLook());
        }
      }
    }
    busy.current = false;
    setPicked(null);
  };
  return [picked ?? themeOf(look), pick];
}

function warmShot(look) {
  const img = new Image();
  img.src = shotUrl(look, document.documentElement.dataset.theme, matchMedia(SMALL).matches ? "phone" : "today");
  return img.decode().catch(() => {});
}

async function putOn(value, click) {
  const still = !click || !document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (still) return setLook(value);
  const { left, top, width, height } = click.target.closest("button").getBoundingClientRect();
  const [x, y] = [left + width / 2, top + height / 2];
  const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  document.documentElement.classList.add("land-changing");
  let failed;
  const change = document.startViewTransition(() => setLook(value).catch((e) => { failed = e; }));
  try {
    await change.ready;
    document.documentElement.animate(
      { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] },
      { duration: 650, easing: "cubic-bezier(0.77, 0, 0.175, 1)", pseudoElement: "::view-transition-new(root)" },
    );
  } catch { /* the browser skipped it: the theme still changes */ }
  await change.finished.catch(() => {});
  document.documentElement.classList.remove("land-changing");
  if (failed) throw failed;
}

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
    // Saving it also emails the owner (supabase/migrations/20261223_…).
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
  const mode = useTheme();
  const other = mode === "light" ? "dark" : "light";
  const [theme, pickTheme] = useThemePick();
  const { label } = LOOKS.find((l) => l.value === theme);

  return (
    <div className="land">
      <header className="land-head">
        <span className="logo-mark land-logo" aria-label="todo"><span className="logo-hash">#</span>todo</span>
        <div className="land-head-end">
          <button type="button" className="icon-btn" aria-label={`Switch to ${other} mode`} title={`Switch to ${other} mode`} onClick={() => setTheme(other)}>
            <Icon name={mode === "light" ? "moon" : "sun"} size={18} />
          </button>
          <a className="btn btn-ghost btn-sm" href="#/signin">Sign in</a>
        </div>
      </header>

      <main>
        <section className="land-hero">
          <div className="land-copy">
            <h1>What does your Tuesday look like?</h1>
            <p className="land-lead">#todo keeps your tasks, projects, routines and countdowns on one calm page.</p>
            <div className="land-ctas">
              <a className="btn btn-primary" href="#invite">Request an invitation</a>
              <a className="btn btn-ghost" href="#/signin">I have an account</a>
            </div>
          </div>
          <figure>
            <Shot name="today" small="phone" eager />
            <figcaption>Sam's Tuesday. Sam is made up, the app isn't.</figcaption>
          </figure>
        </section>

        <section className="land-themes" aria-labelledby="themes-title">
          <h2 id="themes-title">Try the same Tuesday eight ways</h2>
          <div onPointerOver={(e) => { const o = e.target.closest("[data-look-option]")?.dataset.lookOption; if (o) { warmLook(o); warmShot(o); } }}>
            <LookCards label="Theme" options={LOOKS} value={theme} onPick={pickTheme} />
          </div>
        </section>

        <div className="land-rows">
          {ROWS.map((r) => (
            <section key={r.shot} className="land-row">
              <div className="land-copy">
                <h2>{r.title}</h2>
                <p>{r.text}</p>
              </div>
              <Shot name={r.shot} />
            </section>
          ))}
          <section className="land-row">
            <div className="land-copy">
              <h2>It knows when it's night</h2>
              <p>Every theme has a light and a dark side, and follows your device unless you say otherwise. On a phone, the pages move under your thumb.</p>
            </div>
            <div className="land-phones">
              <Shot name="phone" theme="light" />
              <Shot name="phone" theme="dark" />
            </div>
          </section>
        </div>

        <section className="land-more" aria-labelledby="more-title">
          <h2 id="more-title">Things you'll find later</h2>
          <dl>
            {MORE.map(([name, text]) => <div key={name}><dt>{name}</dt><dd>{text}</dd></div>)}
          </dl>
        </section>

        <section className="land-invite" id="invite" aria-labelledby="invite-title">
          <div className="land-copy">
            <h2 id="invite-title">Now, about your Tuesday</h2>
            <p>
              #todo is invite-only, and we let people in a few at a time. Leave your name and email and
              we'll send you an invitation. Other people using #todo can't see what you put in yours.
            </p>
            <p>Join from this browser and it opens in {label}, as you left it.</p>
          </div>
          <div className="card land-invite-card"><InviteForm /></div>
        </section>
      </main>

      <footer className="land-foot">
        <span>#todo</span>
        <a className="link" href="#/signin">Sign in</a>
      </footer>
    </div>
  );
}
