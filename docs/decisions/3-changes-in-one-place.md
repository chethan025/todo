# 3. Changes go through one module

Pages call `src/lib/changes.js` to tick, add, edit and delete. It saves through `src/lib/api.js` and updates every list the change touches.

**Why.** Each page used to know which lists to reload, and each had forgotten some: a status didn't move the totals, a tick in a starred project didn't show under Coming up.

**Rule.** A new list of tasks needs its key in `TASK_LISTS` there. A page never reloads another part's list itself.

**Not included.** Notes and events still save from their own parts, because only one list shows them.
