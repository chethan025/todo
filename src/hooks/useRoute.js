import { useEffect, useState } from "react";

export const ROUTES = ["dashboard", "daily", "scheduled", "reminders", "history"];

function current() {
  const r = window.location.hash.replace(/^#\/?/, "");
  return ROUTES.includes(r) ? r : "dashboard";
}

// The page comes from the URL hash (#/daily), so refreshing keeps it and
// the browser's back button works.
export default function useRoute() {
  const [route, setRoute] = useState(current);

  useEffect(() => {
    const onChange = () => {
      setRoute(current());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);

  return route;
}
