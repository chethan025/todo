# 5. Tests run on a stand-in for Supabase

`scripts/stand-in/supabase.mjs` answers the app's requests from made-up tables, and saves. The browser tests and the landing page's pictures use it.

**Why.** The tests need nothing running and can't touch a real account, and they can look at what was saved.

**Cost.** It knows only the parts of PostgREST the app uses, and the few things the database does by itself (ids, `completed_at`, cascades). A new kind of filter or a new trigger has to be added to it. It doesn't check row-level security.

Playwright isn't a dependency: only these tests and the pictures need it, and it's large.
