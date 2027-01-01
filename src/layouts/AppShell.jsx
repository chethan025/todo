import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Modal from "../ui/Modal";
import Logo from "../ui/Logo";
import Icon from "../ui/Icon";
import Toaster from "../ui/Toaster";
import { formatDate, localDate } from "../lib/date";
import { installMarkdownShortcuts } from "../lib/mdShortcuts";
import { undo, redo, undoState, subscribe } from "../lib/undo";
import useSwipePages from "../hooks/useSwipePages";
import useLoader from "../hooks/useLoader";
import { loadProfile, loadStarredProjects } from "../lib/api";
import { useGlassKit, useLookOf, useProfileLook } from "../lib/look";
import { useProfileAccents } from "../lib/accent";
import ProjectIcon from "../ui/ProjectIcon";
import Markdown from "../ui/Markdown";
import Avatar from "../ui/Avatar";
import { setTheme, useTheme } from "../lib/theme";
import Console from "../ui/relief/Console";
import Shelf from "../ui/clay/Shelf";
import { GlassSearchLink, GlassTabBar, GlassTools } from "../ui/glass/GlassTools";
import StretchHighlight from "../ui/glass/StretchHighlight";

const NAV = [
  { route: "dashboard", label: "Dashboard", short: "Today", icon: "dashboard", tab: true },
  { route: "daily", label: "Daily", icon: "daily" },
  { route: "scheduled", label: "Scheduled", icon: "calendar", tab: true },
  { route: "calendar", label: "Calendar", icon: "week" },
  { route: "projects", label: "Projects", icon: "folder", tab: true },
  { route: "reminders", label: "Reminders", icon: "bell", tab: true },
  { route: "events", label: "Events", icon: "hourglass" },
  { route: "notes", label: "Notes", icon: "note" },
  { route: "history", label: "History", icon: "history" },
];
// Phones: four tabs and More (the rest, plus search and your profile).
const TABS = NAV.filter((n) => n.tab);
const MORE = [
  ...NAV.filter((n) => !n.tab),
  { route: "search", label: "Search", icon: "search" },
  { route: "profile", label: "Settings", icon: "settings" },
];

// Phones: swiping sideways goes through the pages in this order, the tab
// bar's and then More's (hooks/useSwipePages).
const SWIPED = [...TABS, ...NAV.filter((n) => !n.tab)].map((n) => n.route);

// The navigation, per look (`nav` in lib/looks.js):
// - sidebar: down the left (the planner's spine; a quiet stone column in
//   Stone; a floating panel in Glass) with every page, search, your starred
//   projects, undo/redo, the theme and your profile. Narrower screens fold
//   it to icons.
// - header: the logo and the pages across the top.
// - dock: a slim top bar with search and tools, and the pages floating at the
//   bottom of the screen.
// - console: on the right, with a clock and a keypad of pages
//   (ui/relief/Console).
// - shelf: across the top, a coloured block per page (ui/clay/Shelf).
// Glass's top bar is a toolbar of liquid glass controls (ui/glass) over the
// content (the sidebar's own search and tools are hidden by CSS). On phones
// its tab bar is glass too, and More a panel that slides in from the left. The
// highlight of the open page stretches to the next one in both. It doesn't slide
// away while you scroll, but folds into the open tab's icon.
// On phones all of them use a slim top bar and a tab bar at the bottom of the
// screen, which slides away while you scroll down and comes back when you
// scroll up.
//
// Keyboard (when not typing in a field):
//   / or Ctrl/⌘+K  search            N  new task (the page's quick-add bar)
//   J / K          next / previous task   X  tick the focused task
//   Enter          open the focused task  ?  list these shortcuts
//   Ctrl/⌘+Z undo, Ctrl/⌘+Shift+Z or Ctrl+Y redo (in a text field they
//   undo typing instead).
const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
const MOD = isMac ? "⌘" : "Ctrl+";

const typingIn = (t) => t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement || t?.isContentEditable;

const OPEN_DIALOG = ".modal-backdrop:not(.leaving) .modal";

// The task rows on screen (not those behind an open modal).
function taskRows() {
  const scope = document.querySelector(OPEN_DIALOG) ?? document;
  return [...scope.querySelectorAll("[data-task-row]")].filter((el) => el.offsetParent !== null);
}

function moveTaskFocus(step) {
  const rows = taskRows();
  if (!rows.length) return;
  const current = rows.findIndex((r) => r.contains(document.activeElement));
  const next = rows[current < 0 ? (step > 0 ? 0 : rows.length - 1) : Math.min(rows.length - 1, Math.max(0, current + step))];
  const target = next.querySelector(".task-open") ?? next.querySelector(".check");
  target?.focus();
  target?.scrollIntoView({ block: "nearest", behavior: "smooth" });
}

function onKey(e, showHelp) {
  if (typingIn(e.target) || e.altKey) return;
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
  } else if (mod || document.querySelector(OPEN_DIALOG)) {
    // Other shortcuts don't apply with a modifier or while a dialog is open.
  } else if (key === "n") {
    e.preventDefault();
    window.dispatchEvent(new CustomEvent("app:new-task", { cancelable: true }));
  } else if (key === "j" || key === "k") {
    e.preventDefault();
    moveTaskFocus(key === "j" ? 1 : -1);
  } else if (key === "x") {
    const row = taskRows().find((r) => r.contains(document.activeElement));
    const box = row?.querySelector(".check");
    if (box) { e.preventDefault(); box.click(); }
  } else if (e.key === "?") {
    e.preventDefault();
    showHelp();
  }
}

const SHORTCUTS = [
  ["N", "New task (jumps to the add bar)"],
  ["J / K", "Next / previous task"],
  ["Enter", "Open the focused task"],
  ["X", "Tick the focused task"],
  ["/", "Search"],
  ["Esc", "Close a dialog"],
  ["?", "Show these shortcuts"],
];

function ShortcutsHelp({ onClose }) {
  return (
    <Modal title="Keyboard shortcuts" onClose={onClose}>
      <dl className="shortcuts">
        {SHORTCUTS.map(([k, what]) => (
          <div key={k}><dt><kbd>{k}</kbd></dt><dd>{what}</dd></div>
        ))}
        <div><dt><kbd>{MOD}Z</kbd></dt><dd>Undo</dd></div>
        <div><dt><kbd>{MOD}{isMac ? "⇧Z" : "Y"}</kbd></dt><dd>Redo</dd></div>
      </dl>
    </Modal>
  );
}

// [is the page scrolling down?, set it], to put the tab bar out of the way.
function useScrollingDown() {
  const [down, setDown] = useState(false);
  const last = useRef(0);
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      const dy = y - last.current;
      if (Math.abs(dy) < 6) return;
      setDown(dy > 0 && y > 80);
      last.current = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return [down, setDown];
}



// Link to your profile page, shown as your initials.
function ProfileLink({ user, active }) {
  const profile = useLoader(() => loadProfile(user.id), `profile-${user.id}`);
  const label = `Settings (${profile.data?.display_name || user.email})`;
  return (
    <a href="#/profile" className={`profile-link ${active ? "active" : ""}`} aria-label={label} title={label}>
      <Avatar profile={profile.data} email={user.email} size={34} />
    </a>
  );
}

function ThemeButton() {
  const theme = useTheme();
  const next = theme === "light" ? "dark" : "light";
  const label = `Switch to ${next} theme`;
  return (
    <button type="button" className="icon-btn theme-btn" aria-label={label} title={label}
      onClick={() => setTheme(next)}>
      <Icon name={theme === "light" ? "moon" : "sun"} size={17} />
    </button>
  );
}

// What undo and redo would do now.
function useUndo() {
  const s = useSyncExternalStore(subscribe, undoState);
  return {
    canUndo: s.canUndo,
    canRedo: s.canRedo,
    undoTitle: s.undoLabel ? `Undo: ${s.undoLabel} (${MOD}Z)` : "Nothing to undo",
    redoTitle: s.redoLabel ? `Redo: ${s.redoLabel} (${MOD}${isMac ? "⇧Z" : "Y"})` : "Nothing to redo",
  };
}

function ToolbarGlass({ kit, onHelp }) {
  const light = useTheme() === "light";
  return (
    <>
      <GlassTools kit={kit} {...useUndo()} undo={() => { undo(); }} redo={() => { redo(); }}
        light={light} onTheme={() => setTheme(light ? "dark" : "light")} onHelp={onHelp} />
      <GlassSearchLink kit={kit} />
    </>
  );
}

function UndoButtons() {
  const { canUndo, canRedo, undoTitle, redoTitle } = useUndo();
  return (
    <div className="undo-btns" role="group" aria-label="Undo and redo">
      <button type="button" className="icon-btn" onClick={() => undo()} disabled={!canUndo}
        aria-label={undoTitle} title={undoTitle}>
        <Icon name="undo" size={17} />
      </button>
      <button type="button" className="icon-btn" onClick={() => redo()} disabled={!canRedo}
        aria-label={redoTitle} title={redoTitle}>
        <Icon name="redo" size={17} />
      </button>
    </div>
  );
}

// The sidebar (which looks have one: `nav` in lib/looks.js).
function Spine({ route, param, user, onHelp }) {
  const { shortNames, stretchNav } = useLookOf();
  const nameOf = (n) => (shortNames ? n.short ?? n.label : n.label);
  const starred = useLoader(loadStarredProjects, "starred");
  const profile = useLoader(() => loadProfile(user.id), `profile-${user.id}`);
  const name = profile.data?.display_name || user.email;
  const link = (n) => (
    <a key={n.route} href={`#/${n.route}`} title={nameOf(n)}
      className={`spine-link ${route === n.route ? "active" : ""}`}
      aria-current={route === n.route ? "page" : undefined}>
      <Icon name={n.icon} size={18} />
      <span className="spine-label">{nameOf(n)}</span>
    </a>
  );
  return (
    <aside className="spine" aria-label="Main">
      <div className="spine-top">
        <Logo />
        <a href="#/search" className={`spine-search ${route === "search" ? "active" : ""}`} title="Search ( / )">
          <Icon name="search" size={17} />
          <span className="spine-label">Search</span>
          <kbd className="spine-label">/</kbd>
        </a>
      </div>
      <nav className="spine-nav" aria-label="Pages">{stretchNav && <StretchHighlight />}{NAV.map(link)}</nav>
      {starred.data?.length > 0 && (
        <div className="spine-starred">
          {stretchNav && <StretchHighlight />}
          <h2 className="spine-heading spine-label">Starred</h2>
          {starred.data.map((p) => (
            <a key={p.id} href={`#/projects/${p.id}`} title={p.name}
              className={`spine-link spine-project ${route === "projects" && param === p.id ? "active" : ""}`}>
              <ProjectIcon project={p} />
              <span className="spine-label"><Markdown text={p.name} inline noLinks /></span>
            </a>
          ))}
        </div>
      )}
      <div className="spine-foot">
        <div className="spine-tools">
          <UndoButtons />
          <ThemeButton />
          <button type="button" className="icon-btn keys-btn" aria-label="Keyboard shortcuts" title="Keyboard shortcuts ( ? )" onClick={onHelp}>
            <Icon name="keyboard" size={17} />
          </button>
        </div>
        <a href="#/profile" className={`spine-profile ${route === "profile" ? "active" : ""}`} title="Settings">
          <Avatar profile={profile.data} email={user.email} size={32} />
          <span className="spine-label spine-name">{name}</span>
        </a>
      </div>
    </aside>
  );
}

// Every page in a dock at the bottom of the screen (desktop; phones
// use the tab bar).
function Dock({ route }) {
  return (
    <nav className="dock" aria-label="Pages">
      {NAV.map((n) => (
        <a key={n.route} href={`#/${n.route}`} title={n.label}
          className={`dock-link ${route === n.route ? "active" : ""}`}
          aria-current={route === n.route ? "page" : undefined}>
          <Icon name={n.icon} size={18} />
          <span className="dock-label">{n.short ?? n.label}</span>
        </a>
      ))}
    </nav>
  );
}

export default function AppShell({ route, param, user, children }) {
  // Where this look has the navigation, and what it calls the pages.
  const { nav, shortNames, pageInHeader } = useLookOf();
  const kit = useGlassKit();
  const here = [...NAV, ...MORE].find((n) => n.route === route);
  // The theme saved on your profile wins over this browser's copy.
  const profile = useLoader(() => loadProfile(user.id), `profile-${user.id}`);
  useProfileLook(profile.data?.look);
  useProfileAccents(profile.data?.accents);
  const [help, setHelp] = useState(false);
  const [more, setMore] = useState(false);
  const main = useRef(null);
  useSwipePages(main, SWIPED, route);
  const [hideBar, setHideBar] = useScrollingDown();
  useEffect(installMarkdownShortcuts, []);
  useEffect(() => {
    const handler = (e) => onKey(e, () => setHelp(true));
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);
  // N on a page without a quick-add bar: add to Scheduled.
  useEffect(() => {
    const fallback = (e) => setTimeout(() => {
      if (!e.defaultPrevented) window.location.hash = "#/scheduled";
    });
    window.addEventListener("app:new-task", fallback);
    return () => window.removeEventListener("app:new-task", fallback);
  }, []);
  const inMore = MORE.some((n) => n.route === route);

  return (
    <div className={`app ${nav === "sidebar" ? "has-spine" : ""} ${nav === "dock" ? "has-dock" : ""} ${nav === "console" ? "has-console" : ""} ${nav === "shelf" ? "has-shelf" : ""}`}>
      <a className="skip-link" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById("main")?.focus(); }}>Skip to content</a>
      {nav === "sidebar" && <Spine route={route} param={param} user={user} onHelp={() => setHelp(true)} />}
      {nav === "shelf" && (
        <Shelf pages={NAV} route={route} user={user}>
          <UndoButtons />
          <ThemeButton />
          <button type="button" className="icon-btn keys-btn" aria-label="Keyboard shortcuts" title="Keyboard shortcuts ( ? )" onClick={() => setHelp(true)}>
            <Icon name="keyboard" size={17} />
          </button>
        </Shelf>
      )}
      <header className="header">
        <div className="header-inner">
          <Logo />
          {pageInHeader && here && <span className="header-title">{here.short ?? here.label}</span>}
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
                <span className="nav-label">{shortNames ? n.short ?? n.label : n.label}</span>
              </a>
            ))}
          </nav>
          <div className="header-end">
            {kit ? <ToolbarGlass kit={kit} onHelp={() => setHelp(true)} /> : (
              <>
                <UndoButtons />
                <ThemeButton />
                <button type="button" className="icon-btn keys-btn" aria-label="Keyboard shortcuts" title="Keyboard shortcuts ( ? )" onClick={() => setHelp(true)}>
                  <Icon name="keyboard" size={17} />
                </button>
                <a href="#/search" className={`search-btn ${route === "search" ? "active" : ""}`} aria-label="Search" title="Search ( / )">
                  <Icon name="search" size={18} />
                  <span className="search-btn-label">Search</span>
                  <kbd>/</kbd>
                </a>
              </>
            )}
            <span className="header-date">{formatDate(localDate())}</span>
            <ProfileLink user={user} active={route === "profile"} />
          </div>
        </div>
      </header>

      <main ref={main} id="main" tabIndex={-1} className={`main route-${route}`}>{children}</main>

      {nav === "dock" && <Dock route={route} />}
      {nav === "console" && (
        <Console pages={NAV} route={route} param={param} user={user}>
          <UndoButtons />
          <ThemeButton />
          <button type="button" className="icon-btn keys-btn" aria-label="Keyboard shortcuts" title="Keyboard shortcuts ( ? )" onClick={() => setHelp(true)}>
            <Icon name="keyboard" size={17} />
          </button>
        </Console>
      )}

      <nav className={`tabbar ${hideBar && !more ? (kit ? "folded" : "tucked") : ""}`} aria-label="Main">
        {kit ? <GlassTabBar kit={kit} tabs={TABS} value={inMore ? "more" : route} moreOpen={more} onMore={() => setMore(true)}
          folded={hideBar && !more} onUnfold={() => setHideBar(false)} /> : (
          <>
            {TABS.map((n) => (
              <a
                key={n.route}
                href={`#/${n.route}`}
                className={`tab ${route === n.route ? "active" : ""}`}
                aria-current={route === n.route ? "page" : undefined}
                aria-label={n.label}
              >
                <Icon name={n.icon} size={22} />
                <span>{n.short ?? n.label}</span>
              </a>
            ))}
            <button type="button" className={`tab ${inMore ? "active" : ""}`} aria-haspopup="dialog" aria-expanded={more}
              onClick={() => setMore(true)}>
              <Icon name="more" size={22} />
              <span>More</span>
            </button>
          </>
        )}
      </nav>

      {more && (
        <Modal title="More" onClose={() => setMore(false)} className="more-sheet">
          <ul className="more-list">
            {MORE.map((n) => (
              <li key={n.route}>
                <a href={`#/${n.route}`} className={route === n.route ? "active" : ""} onClick={() => setMore(false)}
                  aria-current={route === n.route ? "page" : undefined}>
                  <Icon name={n.icon} size={20} /> {n.label}
                </a>
              </li>
            ))}
          </ul>
        </Modal>
      )}
      {help && <ShortcutsHelp onClose={() => setHelp(false)} />}

      <Toaster />
    </div>
  );
}
