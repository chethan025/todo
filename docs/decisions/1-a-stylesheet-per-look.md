# 1. Each look is a whole stylesheet

Each theme is one stylesheet, loaded as text and put on the page when it's picked (`src/lib/look.js`). Picking an accent rewrites the colours in that text (`src/lib/accent.js`).

**Why.** The nine themes differ in shape, not only in colour, so variables alone can't make them. Only the one in use is loaded, and no theme has to undo another.

**Shared rules.** Six sheets had 787 identical rules. The 610 whose place in the order doesn't matter are now in `base.css`, which each imports first; Clay and Brim share `clay-brim.css`. The rest stay copied: each comes after a rule that differs per look and could lose to it if moved. Relief shares nothing. The imports are resolved when building, so a look is still one text to re-tint.

**Cost.** A change to `base.css` changes six themes: look at all of them, in light and dark.
