import { useEffect } from "react";
import Logo from "../ui/Logo";
import Icon from "../ui/Icon";
import Toaster from "../ui/Toaster";
import { formatDate, localDate } from "../lib/date";
import { installMarkdownShortcuts } from "../lib/mdShortcuts";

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
function onSearchKey(e) {
  const t = e.target;
  const typing = t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement || t?.isContentEditable;
  if (typing || e.altKey) return;
  const mod = e.metaKey || e.ctrlKey;
  if ((e.key === "/" && !mod) || (mod && e.key.toLowerCase() === "k")) {
    e.preventDefault();
    window.location.hash = "#/search";
  }
}

export default function AppShell({ route, children }) {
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
              >
                <Icon name={n.icon} size={18} />
                {n.label}
              </a>
            ))}
          </nav>
          <div className="header-end">
            <a href="#/search" className={`search-btn ${route === "search" ? "active" : ""}`} aria-label="Search" title="Search ( / )">
              <Icon name="search" size={18} />
              <span className="search-btn-label">Search</span>
              <kbd>/</kbd>
            </a>
            <span className="header-date">{formatDate(localDate())}</span>
          </div>
        </div>
      </header>

      <main className="main">{children}</main>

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
