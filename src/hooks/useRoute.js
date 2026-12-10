import { useEffect, useState } from "react";

export const ROUTES = ["dashboard", "daily", "scheduled", "projects", "reminders", "history"];

// "#/projects/abc" -> { route: "projects", param: "abc" }
function current() {
  const [route, param = null] = window.location.hash.replace(/^#\/?/, "").split("/");
  return ROUTES.includes(route) ? { route, param } : { route: "dashboard", param: null };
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
        return next;
      });
    };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);

  return loc;
}
