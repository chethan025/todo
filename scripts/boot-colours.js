// index.html draws in the right look's colours before any of the app has
// loaded, so it needs its own copy of them. This puts it in, from
// src/lib/looks.js, whenever the page is served or built.
//
// Loaded as it's needed: a plain import would have Vite bundle it, and the
// stylesheets it names, into the config.
const looks = () => import(new URL("../src/lib/looks.js", import.meta.url).href);

export async function fillIn(html) {
  const { DEFAULT, LOOK_VALUES, lookOf } = await looks();
  const rule = (value, page = `html[data-look="${value}"]`) => {
    const [dark, light] = lookOf(value).page;
    return `${page} { --boot: ${dark}; } ${page}[data-theme="light"] { --boot: ${light}; }`;
  };
  const places = {
    "/* looks: page colours */": [rule(DEFAULT, "html"), ...LOOK_VALUES.map((v) => rule(v))].join("\n      "),
    '"looks: bars"': JSON.stringify(Object.fromEntries(LOOK_VALUES.map((v) => [v, lookOf(v).bar]))),
    '"looks: default"': JSON.stringify(DEFAULT),
  };
  return Object.entries(places).reduce((page, [place, value]) => {
    if (!page.includes(place)) throw new Error(`index.html has no ${place}`);
    return page.replace(place, () => value);
  }, html);
}

export default () => ({ name: "boot-colours", transformIndexHtml: { order: "pre", handler: fillIn } });
