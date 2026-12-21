import { useEffect, useState } from "react";
import useLoader from "../hooks/useLoader";
import { loadProfile, updateProfile } from "../lib/api";
import { formatDate, greeting, localDate } from "../lib/date";
import Icon from "./Icon";
import Progress from "./Progress";

// The dashboard's greeting with your name, and a quote from your own list,
// in either look:
// - DayPage (Planner): Today as a planner page: the page head (the day's number, weekday and
// month, the greeting with your name and a tally of the day), the page body
// (children: the add line, overdue, tasks and routines) and, at the foot
// of the page, a quote from your own list (a different one each day; the
// arrow shows the next). Name and quotes are set on the profile page (the
// pencil button) and saved in the profiles table, so they follow you to
// every device.
// - ClassicHello (Classic): the greeting with the date above it and the
//   quote in a box beside it.
// - FocusHead (Focus): the date as the page's title, then the greeting and
//   what's left in one line, with the quote in small print.
// - CalmHello (Stone): the greeting, the date and what's left, and the
//   day's progress as an amber line ("4 of 11 done today"), with the quote
//   in small print below.


// Name and quotes saved in this browser by the version before sign-in.
function takeLocal() {
  try {
    const name = JSON.parse(localStorage.getItem("profile-name") ?? "null");
    const quotes = JSON.parse(localStorage.getItem("quotes") ?? "null");
    localStorage.removeItem("profile-name");
    localStorage.removeItem("quotes");
    return { name, quotes };
  } catch {
    return {};
  }
}

// Days since 1970, so the quote changes once a day.
const dayNumber = () => Math.floor(Date.parse(localDate()) / 86400000);

// Your name and today's quote (the arrow shows the next one).
function useHello(userId) {
  const profile = useLoader(() => loadProfile(userId), `profile-${userId}`);
  const name = profile.data?.display_name ?? "";
  const quotes = profile.data?.quotes ?? [];
  const [offset, setOffset] = useState(0);

  const save = async (fields) => {
    profile.setData((p) => ({ ...p, ...fields }));
    if (!(await updateProfile(userId, fields))) profile.reload();
  };

  // Move a name and quotes set before sign-in into the profile, once.
  const p = profile.data;
  useEffect(() => {
    if (!p || p.display_name || p.quotes?.length) return;
    const local = takeLocal();
    const fields = {};
    if (local.name) fields.display_name = local.name;
    if (local.quotes?.length) fields.quotes = local.quotes;
    if (Object.keys(fields).length) save(fields);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p?.id]);

  const quote = quotes.length ? quotes[(dayNumber() + offset) % quotes.length] : null;
  return { name, quote, hasMore: quotes.length > 1, next: () => setOffset((o) => o + 1) };
}

function QuoteActions({ hasMore, next }) {
  return (
    <div className="quote-actions">
      {hasMore && (
        <button type="button" className="icon-btn sm" aria-label="Next quote" title="Next quote" onClick={next}>
          <Icon name="right" size={16} />
        </button>
      )}
      <a className="icon-btn sm" href="#/profile" aria-label="Edit your name and quotes" title="Edit name and quotes (profile)">
        <Icon name="edit" size={15} />
      </a>
    </div>
  );
}

export function DayPage({ subtitle, userId, tally, aside, children }) {
  const { name, quote, hasMore, next } = useHello(userId);
  const today = new Date(`${localDate()}T12:00:00`);
  const part = (opts) => today.toLocaleDateString(undefined, opts);

  return (
    <section className="card day-page" aria-labelledby="today-title">
      <header className="day-head">
        <p className="day-date" aria-label={part({ weekday: "long", day: "numeric", month: "long", year: "numeric" })}>
          <span className="day-num" aria-hidden="true">{part({ day: "numeric" })}</span>
          <span className="day-when" aria-hidden="true">
            <span className="day-weekday">{part({ weekday: "long" })}</span>
            <span className="day-month">{part({ month: "long", year: "numeric" })}</span>
          </span>
        </p>
        <div className="day-hello">
          <h1 id="today-title">{greeting()}{name ? `, ${name}` : ""}</h1>
          <p className="muted">{subtitle}</p>
          {tally}
        </div>
        {aside}
      </header>

      <div className="day-body">{children}</div>

      {/* No empty quote line: it shows once you've added a quote (profile). */}
      {quote && <figure className="quote">
        <blockquote>{quote}</blockquote>
        <QuoteActions hasMore={hasMore} next={next} />
      </figure>}
    </section>
  );
}

export function ClassicHello({ subtitle, userId }) {
  const { name, quote, hasMore, next } = useHello(userId);
  return (
    <div className="page-head hello">
      <div className="hello-text">
        <p className="eyebrow">{formatDate(localDate())}</p>
        <h1>{greeting()}{name ? `, ${name}` : ""}</h1>
        <p className="muted">{subtitle}</p>
      </div>
      {/* No empty quote box: it shows once you've added a quote (profile). */}
      {quote && <figure className="quote">
        <span className="quote-mark" aria-hidden="true">“</span>
        <blockquote>{quote}</blockquote>
        <QuoteActions hasMore={hasMore} next={next} />
      </figure>}
    </div>
  );
}

export function CalmHello({ subtitle, userId, done, total, tally }) {
  const { name, quote, hasMore, next } = useHello(userId);
  const long = new Date(`${localDate()}T12:00:00`).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });
  return (
    <header className="calm-head">
      <div className="calm-hello">
        <h1 id="today-title">{greeting()}{name ? `, ${name}` : ""}</h1>
        <p className="muted">{long} · {subtitle}</p>
      </div>
      {total > 0 && (
        <div className="calm-progress">
          <Progress value={done} max={total} />
          <span className="small muted"><strong>{done}</strong> of {total} done today</span>
        </div>
      )}
      {tally}
      {quote && <figure className="quote calm-quote">
        <blockquote>{quote}</blockquote>
        <QuoteActions hasMore={hasMore} next={next} />
      </figure>}
    </header>
  );
}

export function FocusHead({ subtitle, userId }) {
  const { name, quote, hasMore, next } = useHello(userId);
  const long = new Date(`${localDate()}T12:00:00`).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });
  return (
    <header className="focus-head">
      <h1 id="today-title">{long}</h1>
      <p className="muted">{greeting()}{name ? `, ${name}` : ""} · {subtitle}</p>
      {quote && <figure className="quote focus-quote">
        <blockquote>{quote}</blockquote>
        <QuoteActions hasMore={hasMore} next={next} />
      </figure>}
    </header>
  );
}
