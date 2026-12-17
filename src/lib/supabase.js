import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Invite and password-reset emails link back with "#access_token=…&type=…"
// (or "#error_description=…" when the link has expired). Read it before the
// client signs in from it and clears the hash.
function readAuthLink() {
  if (typeof window === "undefined") return {};
  const params = new URLSearchParams(window.location.hash.replace(/^#\/?/, ""));
  return {
    // "invite" or "recovery": ask for a new password first.
    type: params.get("access_token") ? params.get("type") : null,
    error: params.get("error_description"),
  };
}
export const authLink = readAuthLink();
if (authLink.error) window.history.replaceState(null, "", window.location.pathname + window.location.search);

export const supabase = createClient(supabaseUrl, supabaseKey);
