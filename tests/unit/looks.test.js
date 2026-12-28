import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { fillIn } from "../../scripts/boot-colours.js";
import { DEFAULT, LOOKS, LOOK_VALUES, accentOf, firstLook, lookOf, themeOf, valid } from "../../src/lib/looks.js";

const file = (path) => new URL(`../../${path}`, import.meta.url);
const HEX = /^#[0-9a-f]{6}$/;
const themes = LOOKS.map((l) => l.value);

test("every look is complete", () => {
  for (const value of LOOK_VALUES) {
    const look = lookOf(value);
    assert.ok(look.label && look.text, `${value}: a label and a text`);
    assert.ok(["sidebar", "header", "dock", "console", "shelf"].includes(look.nav), `${value}: nav`);
    assert.ok(["side", "strip", "bare"].includes(look.calendar), `${value}: calendar`);
    for (const colors of [look.bar, look.page]) assert.ok(colors.length === 2 && colors.every((c) => HEX.test(c)), `${value}: bar and page colours`);
    assert.equal(look.accents[0].value, null, `${value}: its own colour first`);
    assert.match(look.accents[0].hex, HEX);
    assert.ok(look.accents.slice(1).every((a) => HEX.test(a.value) && a.label), `${value}: accents`);
    assert.ok(valid(accentOf(value)), `${value}: has a look to take its accent from`);
  }
});

test("every theme has its stylesheet, its Today and a drawing in Settings", () => {
  const drawings = readFileSync(file("src/styles/look-picker.css"), "utf8");
  for (const theme of themes) {
    assert.ok(existsSync(file(`src/styles/${theme}.css`)), `${theme}.css`);
    assert.ok(existsSync(file(`src/ui/${theme}/Today.jsx`)), `ui/${theme}/Today.jsx`);
    assert.ok(drawings.includes(`.look-preview-${theme}`), `a drawing of ${theme}`);
    assert.equal(themeOf(firstLook(theme)), theme);
  }
  assert.deepEqual([...new Set(LOOK_VALUES.map(themeOf))].sort(), [...themes].sort());
});

test("index.html starts in the right colours", async () => {
  const html = await fillIn(readFileSync(file("index.html"), "utf8"));
  assert.ok(html.includes(`saved : "${DEFAULT}"`));
  for (const value of LOOK_VALUES) {
    assert.ok(html.includes(`html[data-look="${value}"] { --boot: ${lookOf(value).page[0]}; }`), value);
    assert.ok(html.includes(`"${value}":${JSON.stringify(lookOf(value).bar)}`), value);
  }
});
