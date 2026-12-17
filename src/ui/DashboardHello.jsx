import { useState } from "react";
import { formatDate, greeting, localDate } from "../lib/date";
import Icon from "./Icon";

// The dashboard's greeting with your name, and a quote from your own list
// (a different one each day; the arrow shows the next). Both are set with
// the pencil button and kept in this browser (localStorage).

const NAME_KEY = "profile-name";
const QUOTES_KEY = "quotes";
const DEFAULT_QUOTES = ["Fuck your life before life fucks you."];

function read(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    return v === null ? fallback : JSON.parse(v);
  } catch {
    return fallback;
  }
}
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode */ }
}

// Days since 1970, so the quote changes once a day.
const dayNumber = () => Math.floor(Date.parse(localDate()) / 86400000);

function SettingsForm({ name, quotes, onSave, onCancel }) {
  const [n, setN] = useState(name);
  const [q, setQ] = useState(quotes.join("\n"));
  return (
    <form className="form hello-form" onSubmit={(e) => {
      e.preventDefault();
      onSave(n.trim(), q.split("\n").map((x) => x.trim()).filter(Boolean));
    }}>
      <label className="field">Your name
        <input value={n} onChange={(e) => setN(e.target.value)} placeholder="e.g. Alex" autoFocus />
      </label>
      <label className="field">Quotes <span className="muted small">(one per line)</span>
        <textarea rows={4} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Something that keeps you going" />
      </label>
      <div className="actions">
        <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel}>Cancel</button>
        <button className="btn btn-primary btn-sm">Save</button>
      </div>
    </form>
  );
}

export default function DashboardHello({ subtitle }) {
  const [name, setName] = useState(() => read(NAME_KEY, ""));
  const [quotes, setQuotes] = useState(() => read(QUOTES_KEY, DEFAULT_QUOTES));
  const [offset, setOffset] = useState(0);
  const [editing, setEditing] = useState(false);
  const quote = quotes.length ? quotes[(dayNumber() + offset) % quotes.length] : null;

  return (
    <div className="page-head hello">
      <div className="hello-text">
        <p className="eyebrow">{formatDate(localDate())}</p>
        <h1>{greeting()}{name ? `, ${name}` : ""}</h1>
        <p className="muted">{subtitle}</p>
      </div>
      {editing ? (
        <SettingsForm name={name} quotes={quotes} onCancel={() => setEditing(false)}
          onSave={(n, q) => {
            setName(n); write(NAME_KEY, n);
            setQuotes(q); write(QUOTES_KEY, q);
            setOffset(0); setEditing(false);
          }} />
      ) : (
        <figure className="quote">
          <span className="quote-mark" aria-hidden="true">“</span>
          <blockquote>{quote ?? <span className="muted">Add a quote that keeps you going.</span>}</blockquote>
          <div className="quote-actions">
            {quotes.length > 1 && (
              <button type="button" className="icon-btn sm" aria-label="Next quote" title="Next quote"
                onClick={() => setOffset((o) => o + 1)}>
                <Icon name="right" size={16} />
              </button>
            )}
            <button type="button" className="icon-btn sm" aria-label="Edit your name and quotes" title="Edit name and quotes"
              onClick={() => setEditing(true)}>
              <Icon name="edit" size={15} />
            </button>
          </div>
        </figure>
      )}
    </div>
  );
}
