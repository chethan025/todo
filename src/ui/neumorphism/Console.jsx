import useLoader from "../../hooks/useLoader";
import useNow from "../../hooks/useNow";
import { loadProfile, loadStarredProjects } from "../../lib/api";
import Avatar from "../Avatar";
import Icon from "../Icon";
import Logo from "../Logo";
import Markdown from "../Markdown";
import ProjectIcon from "../ProjectIcon";

// Neumorphism: the navigation, a moulded console on the right of the screen.
// From the top: the logo and search, a sunken display with the time and
// date, a keypad with a key per page (the open page's key stays pressed in),
// your starred projects, then the tools (children) and your profile.
// Phones use the shared top bar and tab bar instead.
function Clock() {
  const now = useNow(1000);
  return (
    <p className="console-display">
      <time className="console-time">
        {String(now.getHours()).padStart(2, "0")}<span aria-hidden="true">:</span>{String(now.getMinutes()).padStart(2, "0")}
      </time>
      <span className="console-date">{now.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })}</span>
    </p>
  );
}

export default function Console({ pages, route, param, user, children }) {
  const starred = useLoader(loadStarredProjects, "starred");
  const profile = useLoader(() => loadProfile(user.id), `profile-${user.id}`);
  return (
    <aside className="console" aria-label="Main">
      <div className="console-top">
        <Logo />
        <a href="#/search" className={`round-key ${route === "search" ? "active" : ""}`} aria-label="Search" title="Search ( / )"
          aria-current={route === "search" ? "page" : undefined}>
          <Icon name="search" size={18} />
        </a>
      </div>
      <Clock />
      <nav className="keypad" aria-label="Pages">
        {pages.map((n) => (
          <a key={n.route} href={`#/${n.route}`} title={n.short ?? n.label}
            className={`key ${route === n.route ? "active" : ""}`}
            aria-current={route === n.route ? "page" : undefined}>
            <Icon name={n.icon} size={20} />
            <span className="key-label">{n.short ?? n.label}</span>
          </a>
        ))}
      </nav>
      {starred.data?.length > 0 && (
        <div className="console-starred">
          <h2 className="console-heading">Starred</h2>
          {starred.data.map((p) => (
            <a key={p.id} href={`#/projects/${p.id}`} title={p.name}
              className={`console-project ${route === "projects" && param === p.id ? "active" : ""}`}>
              <ProjectIcon project={p} />
              <span className="console-name"><Markdown text={p.name} inline noLinks /></span>
            </a>
          ))}
        </div>
      )}
      <div className="console-foot">
        <div className="console-tools">{children}</div>
        <a href="#/profile" className={`console-profile ${route === "profile" ? "active" : ""}`} title="Settings"
          aria-current={route === "profile" ? "page" : undefined}>
          <Avatar profile={profile.data} email={user.email} size={34} />
          <span className="console-name">{profile.data?.display_name || user.email}</span>
        </a>
      </div>
    </aside>
  );
}
