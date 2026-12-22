import { useEffect, useState } from "react";

export const ROUTES = ["dashboard", "daily", "scheduled", "calendar", "projects", "reminders", "events", "notes", "history", "search", "profile", "signin"];

// "#/projects/abc/xyz" -> { route: "projects", param: "abc", focus: "xyz" }
// `focus` names an item to open and scroll to (e.g. from search).
function current() {
  const [route, param = null, focus = null] = window.location.hash.replace(/^#\/?/, "").split("/");
  return ROUTES.includes(route)
    ? { route, param: param && decodeURIComponent(param), focus }
    : { route: "dashboard", param: null, focus: null };
}

// The page comes from the URL hash (#/daily), so refreshing keeps it and
// the browser's back button works.
export default function useRoute() {
  const [loc, setLoc] = useState(current);

  useEffect(() => {
    const onChange = () => {
      const next = current();
      setLoc((prev) => {
        if (prev.route !== next.route) window.scrollTo(0, 0);
        const same = prev.route === next.route && prev.param === next.param && prev.focus === next.focus;
        return same ? prev : next;
      });
    };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);

  return loc;
}
