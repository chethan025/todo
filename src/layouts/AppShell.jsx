import { useEffect, useState, useSyncExternalStore } from "react";
import Logo from "../ui/Logo";
import Icon from "../ui/Icon";
import Toaster from "../ui/Toaster";
import { formatDate, localDate } from "../lib/date";
import { installMarkdownShortcuts } from "../lib/mdShortcuts";
import { undo, redo, undoState, subscribe } from "../lib/undo";
import useLoader from "../hooks/useLoader";
import { loadProfile } from "../lib/api";
import Avatar from "../ui/Avatar";
import { currentTheme, setTheme } from "../lib/theme";

const NAV = [
  { route: "dashboard", label: "Dashboard", icon: "dashboard" },
  { route: "daily", label: "Daily", icon: "daily" },
  { route: "scheduled", label: "Scheduled", icon: "calendar" },
  { route: "projects", label: "Projects", icon: "folder" },
  { route: "reminders", label: "Reminders", icon: "bell" },
  { route: "events", label: "Events", icon: "hourglass" },
  { route: "history", label: "History", icon: "history" },
];

// Header with logo and navigation; on phones the navigation moves to a
// tab bar at the bottom of the screen.
// "/" or Ctrl/⌘+K (when not typing in a field) opens search.
// Ctrl/⌘+Z undoes the last change, Ctrl/⌘+Shift+Z or Ctrl+Y redoes it
// (in a text field they undo typing instead).
function onSearchKey(e) {
  const t = e.target;
  const typing = t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement || t?.isContentEditable;
  if (typing || e.altKey) return;
  const mod = e.metaKey || e.ctrlKey;
  const key = e.key.toLowerCase();
  if ((e.key === "/" && !mod) || (mod && key === "k")) {
    e.preventDefault();
    window.location.hash = "#/search";
  } else if (mod && key === "z") {
    e.preventDefault();
    if (e.shiftKey) redo(); else undo();
  } else if (mod && key === "y" && !e.metaKey) {
    e.preventDefault();
    redo();
  }
}

const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
const MOD = isMac ? "⌘" : "Ctrl+";

// Link to your profile page, shown as your initials.
function ProfileLink({ user, active }) {
  const profile = useLoader(() => loadProfile(user.id), `profile-${user.id}`);
  const label = `Your profile (${profile.data?.display_name || user.email})`;
  return (
    <a href="#/profile" className={`profile-link ${active ? "active" : ""}`} aria-label={label} title={label}>
      <Avatar profile={profile.data} email={user.email} size={34} />
    </a>
  );
}

function ThemeButton() {
  const [theme, setState] = useState(currentTheme);
  useEffect(() => {
    const sync = () => setState(currentTheme());
    window.addEventListener("app:theme", sync);
    return () => window.removeEventListener("app:theme", sync);
  }, []);
  const next = theme === "light" ? "dark" : "light";
  const label = `Switch to ${next} theme`;
  return (
    <button type="button" className="icon-btn theme-btn" aria-label={label} title={label}
      onClick={() => { setTheme(next); setState(next); }}>
      <Icon name={theme === "light" ? "moon" : "sun"} size={17} />
    </button>
  );
}

function UndoButtons() {
  const s = useSyncExternalStore(subscribe, undoState);
  const undoTitle = s.undoLabel ? `Undo: ${s.undoLabel} (${MOD}Z)` : "Nothing to undo";
  const redoTitle = s.redoLabel ? `Redo: ${s.redoLabel} (${MOD}${isMac ? "⇧Z" : "Y"})` : "Nothing to redo";
  return (
    <div className="undo-btns" role="group" aria-label="Undo and redo">
      <button type="button" className="icon-btn" onClick={() => undo()} disabled={!s.canUndo}
        aria-label={undoTitle} title={undoTitle}>
        <Icon name="undo" size={17} />
      </button>
      <button type="button" className="icon-btn" onClick={() => redo()} disabled={!s.canRedo}
        aria-label={redoTitle} title={redoTitle}>
        <Icon name="redo" size={17} />
      </button>
    </div>
  );
}

export default function AppShell({ route, user, children }) {
  useEffect(installMarkdownShortcuts, []);
  useEffect(() => {
    document.addEventListener("keydown", onSearchKey);
    return () => document.removeEventListener("keydown", onSearchKey);
  }, []);

  return (
    <div className="app">
      <header className="header">
        <div className="header-inner">
          <Logo />
          <nav className="nav" aria-label="Main">
            {NAV.map((n) => (
              <a
                key={n.route}
                href={`#/${n.route}`}
                className={`nav-link ${route === n.route ? "active" : ""}`}
                aria-current={route === n.route ? "page" : undefined}
                title={n.label}
              >
                <Icon name={n.icon} size={18} />
                <span className="nav-label">{n.label}</span>
              </a>
            ))}
          </nav>
          <div className="header-end">
            <UndoButtons />
            <ThemeButton />
            <a href="#/search" className={`search-btn ${route === "search" ? "active" : ""}`} aria-label="Search" title="Search ( / )">
              <Icon name="search" size={18} />
              <span className="search-btn-label">Search</span>
              <kbd>/</kbd>
            </a>
            <span className="header-date">{formatDate(localDate())}</span>
            <ProfileLink user={user} active={route === "profile"} />
          </div>
        </div>
      </header>

      <main className={`main route-${route}`}>{children}</main>

      <nav className="tabbar" aria-label="Main">
        {NAV.map((n) => (
          <a
            key={n.route}
            href={`#/${n.route}`}
            className={`tab ${route === n.route ? "active" : ""}`}
            aria-current={route === n.route ? "page" : undefined}
            aria-label={n.label}
          >
            <Icon name={n.icon} size={22} />
            <span>{n.label}</span>
          </a>
        ))}
      </nav>

      <Toaster />
    </div>
  );
}
