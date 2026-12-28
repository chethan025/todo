# 2. One live copy of what's loaded

Everything loaded has a key, and there is one copy per key (`src/lib/live.js`), however many parts of the screen show it.

**Why.** Each used to hold its own copy, so the sidebar kept showing a project after it was renamed, starred or deleted on the page beside it.

**Changes while loading.** A change shows at once, before it's saved. If a load was already on its way it may bring the old value, so changes are repeated on any load that started before they were saved.

**Not chosen.** A data library (TanStack Query, SWR) would do this too. This is about 150 lines, fits the saved-on-device copy and undo, and adds nothing to install.
