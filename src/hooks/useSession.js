import { useEffect, useState } from "react";
import { supabase, authLink } from "../lib/supabase";
import { clearLoaderCache, openLoaderCache } from "./useLoader";

// The signed-in session: undefined while it's being checked, null when
// signed out. needsPassword: opened from an invite or password-reset email,
// so a password has to be set before using the app.
export default function useSession() {
  const [session, setSession] = useState(undefined);
  const [needsPassword, setNeedsPassword] = useState(authLink.type === "invite" || authLink.type === "recovery");

  useEffect(() => {
    // A signed-in session shows once what this device kept for it is read.
    let latest;
    let account = null;
    let reading = Promise.resolve();
    const show = (s) => {
      latest = s ?? null;
      const id = latest?.user.id ?? null;
      if (!id) account = null;
      else if (id !== account) {
        account = id;
        reading = openLoaderCache(id);
      }
      if (!id) setSession(null);
      else reading.then(() => { if (latest?.user.id === id) setSession(latest); });
    };
    supabase.auth.getSession().then(({ data, error }) => {
      show(data.session);
      // Nobody is signed in (and it isn't just that the check failed).
      if (!data.session && !error) clearLoaderCache();
    });
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      show(s);
      if (event === "PASSWORD_RECOVERY") setNeedsPassword(true);
      if (event === "SIGNED_OUT") {
        setNeedsPassword(false);
        clearLoaderCache(); // the next account starts from fresh data
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return { session, needsPassword, passwordSet: () => setNeedsPassword(false) };
}
