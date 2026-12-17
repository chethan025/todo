import { useEffect, useState } from "react";
import useLoader from "../hooks/useLoader";
import { loadProfile, updateProfile } from "../lib/api";
import { formatDate, greeting, localDate } from "../lib/date";
import Icon from "./Icon";

// The dashboard's greeting with your name, and a quote from your own list
// (a different one each day; the arrow shows the next). Both are set with
// the profile page (the pencil button) and saved in the profiles table, so
// they follow you to every device.

const DEFAULT_QUOTES = ["Fuck your life before life fucks you."];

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

export default function DashboardHello({ subtitle, userId }) {
  const profile = useLoader(() => loadProfile(userId), `profile-${userId}`);
  const name = profile.data?.display_name ?? "";
  const quotes = profile.data?.quotes?.length ? profile.data.quotes : DEFAULT_QUOTES;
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

  return (
    <div className="page-head hello">
      <div className="hello-text">
        <p className="eyebrow">{formatDate(localDate())}</p>
        <h1>{greeting()}{name ? `, ${name}` : ""}</h1>
        <p className="muted">{subtitle}</p>
      </div>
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
          <a className="icon-btn sm" href="#/profile" aria-label="Edit your name and quotes" title="Edit name and quotes (profile)">
            <Icon name="edit" size={15} />
          </a>
        </div>
      </figure>
    </div>
  );
}
