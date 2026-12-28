# 4. One record per look

`src/lib/looks.js` says everything a look is apart from its stylesheet: names, colours, accents, where the navigation goes and how a few pages are laid out. Code asks for the property (`nav === "dock"`), not for the look (`look === "focus" || look === "cozy-tea"`).

**Why.** Adding a look meant finding every such list, in six files. The tests now say what a new one is missing.

**The start-up copy.** `index.html` draws in the right colours before any of the app has loaded, so it can't ask the record. `vite.config.js` fills them in from it.

**Today.** The data and the parts of Today are made once, in `src/pages/Dashboard.jsx`. Each theme's `src/ui/<theme>/Today.jsx` only puts them in place.
