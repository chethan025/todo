import { useEffect, useRef, useState } from "react";
import { search, loadAllTags } from "../lib/api";
import useLoader from "../hooks/useLoader";
import { formatDate, taskDateText } from "../lib/date";
import { plainText, snippet } from "../lib/text";
import { taskLink } from "../lib/taskDates";
import { currentTime, eventStatus, eventWhen } from "../lib/events";
import Empty from "../ui/Empty";
import LoadFailed from "../ui/LoadFailed";
import Skeleton from "../ui/Skeleton";
import Icon from "../ui/Icon";
import { TodayLevel } from "../ui/brim/Level";

const MIN = 2;

const EVENT_STATUS = { countdown: "Counting down", ongoing: "Ongoing", upcoming: "Upcoming", past: "Past" };

// The query, with each match wrapped in <mark>.
function Highlight({ text, q }) {
  if (!text) return null;
  const lower = text.toLowerCase();
  const needle = q.toLowerCase();
  const parts = [];
  let at = 0;
  for (let i = lower.indexOf(needle); i >= 0 && needle; i = lower.indexOf(needle, at)) {
    if (i > at) parts.push(text.slice(at, i));
    parts.push(<mark key={i}>{text.slice(i, i + needle.length)}</mark>);
    at = i + needle.length;
  }
  parts.push(text.slice(at));
  return <>{parts}</>;
}

function Result({ href, icon, title, context, body, done, q, tags }) {
  return (
    <li>
      <a className={`result ${done ? "done" : ""}`} href={href}>
        <Icon name={icon} size={18} />
        <span className="result-main">
          <span className="result-title"><Highlight text={plainText(title)} q={q} /></span>
          {context && <span className="result-context">{context}</span>}
          {body && <span className="result-body"><Highlight text={snippet(body, q)} q={q} /></span>}
          {tags?.length > 0 && (
            <span className="result-tags">
              {tags.map((t) => <span key={t} className={`todo-tag ${q.replace(/^#/, "").toLowerCase() === t ? "hit" : ""}`}>#{t}</span>)}
            </span>
          )}
        </span>
        {done && <span className="pill">Done</span>}
      </a>
    </li>
  );
}

function Group({ title, items, children }) {
  if (!items.length) return null;
  return (
    <section className="card result-group">
      <h2>{title} <span className="count">{items.length}</span></h2>
      <ul className="result-list">{children}</ul>
    </section>
  );
}

// Matches title/body text, except when only the title matched: then no body line.
const bodyIf = (body, q) => (body && body.toLowerCase().includes(q.toLowerCase()) ? body : null);

export default function SearchPage({ param }) {
  const [q, setQ] = useState(param ?? "");
  // Back/forward to another #/search/<query> link updates the box.
  const [linked, setLinked] = useState(param);
  if (param !== linked) {
    setLinked(param);
    setQ(param ?? "");
  }
  const [results, setResults] = useState(null);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  const [loading, setLoading] = useState(false);
  const latest = useRef(0);
  const input = useRef(null);
  const query = q.trim();

  useEffect(() => { input.current?.focus(); }, []);

  // Search as you type (after a short pause), keeping the query in the URL
  // so back/refresh return to the same results.
  useEffect(() => {
    const id = ++latest.current;
    const timer = setTimeout(async () => {
      history.replaceState(null, "", query ? `#/search/${encodeURIComponent(query)}` : "#/search");
      if (query.length < MIN) {
        setResults(null);
        setFailed(false);
        setLoading(false);
        return;
      }
      setLoading(true);
      const r = await search(query);
      if (id === latest.current) {
        setResults(r);
        setFailed(r === null);
        setLoading(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [query, tries]);

  const tags = useLoader(loadAllTags, "all-tags");
  const total = results ? Object.values(results).reduce((n, list) => n + list.length, 0) : 0;
  const projectName = (t) => t.project?.name && plainText(t.project.name);

  return (
    <div className="page search-page">
      <div className="page-head">
        <div>
          <p className="eyebrow">Find anything</p>
          <h1>Search</h1>
        </div>
        <TodayLevel />
      </div>

      <label className="search-box">
        <Icon name="search" size={20} />
        <input ref={input} type="search" value={q} onChange={(e) => setQ(e.target.value)}
          placeholder="Search tasks, projects, reminders, events and notes…" aria-label="Search" />
        {loading && <span className="spinner" aria-label="Searching" />}
      </label>

      {query.length < MIN ? (
        <>
          <p className="muted search-hint">Type at least {MIN} letters, or #tag to find todos with that tag. Hidden projects aren't searched.</p>
          {tags.data?.length > 0 && (
            <section className="card search-tags">
              <h2><Icon name="tag" size={16} /> Tags <span className="count">{tags.data.length}</span></h2>
              <div className="tag-filter-list">
                {tags.data.map(({ tag, count }) => (
                  <button key={tag} type="button" className="tag-chip" onClick={() => setQ(`#${tag}`)}>
                    #{tag} <span className="tag-count">{count}</span>
                  </button>
                ))}
              </div>
            </section>
          )}
        </>
      ) : failed ? (
        <LoadFailed loader={{ reload: () => { setFailed(false); setTries((n) => n + 1); } }} />
      ) : !results ? (
        <Skeleton rows={4} />
      ) : total === 0 ? (
        <Empty icon="search">Nothing matches "{query}".</Empty>
      ) : (
        <div className="results">
          <p className="muted small">{total} result{total === 1 ? "" : "s"}</p>

          <Group title="Projects" items={results.projects}>
            {results.projects.map((p) => (
              <Result key={p.id} q={query} href={`#/projects/${p.id}`} icon={p.starred ? "star" : "folder"}
                title={p.name} body={bodyIf(p.description, query)} />
            ))}
          </Group>

          <Group title="Project todos" items={results.projectTodos}>
            {results.projectTodos.map((t) => (
              <Result key={t.id} q={query} href={taskLink(t)} icon="folder" done={t.completed}
                title={t.title} context={[projectName(t), taskDateText(t)].filter(Boolean).join(" · ")}
                body={bodyIf(t.note, query)} tags={t.tags} />
            ))}
          </Group>

          <Group title="Scheduled tasks" items={results.tasks}>
            {results.tasks.map((t) => (
              <Result key={t.id} q={query} href={taskLink(t)} icon="calendar" done={t.completed}
                title={t.title} context={taskDateText(t)} body={bodyIf(t.note, query)} />
            ))}
          </Group>

          <Group title="Reminders" items={results.reminders}>
            {results.reminders.map((t) => (
              <Result key={t.id} q={query} href={`#/reminders/${t.id}`} icon="bell" done={t.completed}
                title={t.title} body={bodyIf(t.note, query)} />
            ))}
          </Group>

          <Group title="Routines" items={results.routines}>
            {results.routines.map((t) => (
              <Result key={t.id} q={query} href="#/daily" icon="daily" title={t.title} body={bodyIf(t.note, query)} />
            ))}
          </Group>

          <Group title="Events" items={results.events}>
            {results.events.map((e) => currentTime(e)).map((e) => (
              <Result key={e.id} q={query} href={`#/events/${e.id}`} icon="hourglass" title={e.name}
                context={`${eventWhen(e)} · ${EVENT_STATUS[eventStatus(e)]}`} body={bodyIf(e.description, query)} />
            ))}
          </Group>

          <Group title="Notes" items={results.notes}>
            {results.notes.map((n) => n.kind === "event" ? (
              <Result key={`e${n.id}`} q={query} href={`#/events/${n.event.id}`} icon="note"
                title={snippet(n.text, query, 30, 60)}
                context={`Note on event "${plainText(n.event.name)}" · ${formatDate(n.date, { weekday: false })}`} />
            ) : n.kind === "project" ? (
              <Result key={`p${n.id}`} q={query} href={`#/notes/${n.id}`} icon="note" tags={n.tags}
                title={n.title} context={n.project ? `Note · ${plainText(n.project.name)}` : "Note"} body={bodyIf(n.text, query)} />
            ) : (
              <Result key={`t${n.id}`} q={query} href={taskLink(n.task)} icon="note"
                title={snippet(n.text, query, 30, 60)}
                context={`Note on "${plainText(n.task.title)}"${n.project ? ` · ${plainText(n.project.name)}` : ""} · ${formatDate(n.date, { weekday: false })}`} />
            ))}
          </Group>
        </div>
      )}
    </div>
  );
}
