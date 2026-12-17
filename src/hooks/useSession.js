import { useEffect, useState } from "react";
import { supabase, authLink } from "../lib/supabase";
import { clearLoaderCache } from "./useLoader";

// The signed-in session: undefined while it's being checked, null when
// signed out. needsPassword: opened from an invite or password-reset email,
// so a password has to be set before using the app.
export default function useSession() {
  const [session, setSession] = useState(undefined);
  const [needsPassword, setNeedsPassword] = useState(authLink.type === "invite" || authLink.type === "recovery");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session ?? null));
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s ?? null);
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
