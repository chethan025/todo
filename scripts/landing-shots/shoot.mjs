// Takes the landing page's screenshots: every scene below, in every theme,
// light and dark, from the real app showing made-up data (sample.mjs).
// Run it again after changing how a page or a theme looks:
//
//   npm i --no-save playwright sharp && npx playwright install chromium
//   node scripts/landing-shots/shoot.mjs              everything
//   node scripts/landing-shots/shoot.mjs glass today  one theme, one scene
//
// Saves public/landing/<theme>-<light|dark>/<scene>.png.
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import sharp from "sharp";
import { createServer } from "vite";
import { NOW, answer, breadId, checklistTask, session } from "./sample.mjs";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const LOOKS = ["planner", "glass", "focus", "stone", "relief", "clay", "tiles", "cozy-scarf", "classic"];

// today and phone are the whole window. The rest are cropped to the part worth
// looking at: `of` with a little room around it, the window narrowed until
// `of` is about as wide as the picture. `css` tidies away what isn't the point.
// Sizes are the same in every theme, so the landing page doesn't move when the
// theme changes.
const SCENES = {
  today: { hash: "#/", window: { width: 1280, height: 800 } },
  calendar: { hash: "#/calendar", of: ".cv-week", width: 900, height: 620, css: ".cv-side { display: none !important; } .cv { grid-template-columns: minmax(0, 1fr) !important; }" },
  projects: { hash: `#/projects/${breadId}`, of: ".board", width: 800, height: 400, css: ".board { display: grid !important; grid-template-columns: repeat(3, minmax(0, 1fr)) !important; grid-auto-flow: row; } .board-col.st-none, .board-col:nth-child(n+5), .board-add { display: none !important; } .card:has(.board) { min-height: 900px; }" },
  task: { hash: `#/projects/${breadId}/${checklistTask.id}`, of: "[role=dialog]", width: 720, height: 520, pad: 0, css: ".modal { width: 720px !important; max-width: none !important; } .editor-props > :nth-child(n+7), .inline-desc-btn { display: none !important; } [role=dialog] .panel-section ~ .panel-section, .modal-foot { visibility: hidden; }" },
  events: { hash: "#/events", of: ".event-list", width: 880, height: 430, css: ".card:has(.event-list) { min-height: 900px; align-content: start; } .card:has(.event-list) ~ .card { visibility: hidden; }" },
  phone: { hash: "#/", window: { width: 390, height: 800 }, phone: true },
};

const only = process.argv.slice(2);
const looks = LOOKS.filter((l) => !only.some((o) => LOOKS.includes(o)) || only.includes(l));
const scenes = Object.keys(SCENES).filter((s) => !only.some((o) => SCENES[o]) || only.includes(s));

process.env.VITE_SUPABASE_URL = "https://sample.supabase.co";
process.env.VITE_SUPABASE_ANON_KEY = "sample";
const server = await createServer({ root: ROOT, server: { port: 5199, hmr: false, watch: null }, logLevel: "error" });
await server.listen();
const url = server.resolvedUrls.local[0]; // another port if 5199 is taken
const browser = await chromium.launch();

async function shoot(look, theme, name) {
  const scene = SCENES[name];
  const viewport = scene.window ?? { width: 1360, height: 1200 };
  const context = await browser.newContext({
    viewport, deviceScaleFactor: scene.phone ? 2 : 1.5, reducedMotion: "reduce", timezoneId: "UTC", locale: "en-GB", colorScheme: theme,
    isMobile: Boolean(scene.phone), hasTouch: Boolean(scene.phone),
  });
  await context.addInitScript(([s, l, t]) => {
    localStorage.setItem("sb-sample-auth-token", JSON.stringify(s));
    localStorage.setItem("look", l);
    localStorage.setItem("theme", t);
    localStorage.setItem("project-view", "board");
    localStorage.setItem("projects-sidebar", "closed");
  }, [session, look, theme]);
  await context.route("https://sample.supabase.co/**", (route) => {
    const req = route.request();
    const asked = new URL(req.url());
    const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-expose-headers": "*" };
    if (!asked.pathname.startsWith("/rest/")) return route.fulfill({ status: 200, headers: cors, json: session.user });
    const rows = answer(asked);
    const one = req.headers().accept?.includes("pgrst.object");
    return route.fulfill({ status: 200, headers: { ...cors, "content-range": `0-${rows.length}/${rows.length}` }, json: one ? rows[0] ?? null : rows });
  });
  const page = await context.newPage();
  page.on("pageerror", (e) => console.error(look, theme, name, e.message));
  await page.clock.install({ time: new Date(`${NOW}Z`) });
  await page.goto(url + scene.hash);
  await page.waitForSelector("main", { state: "attached" });
  if (scene.css) await page.addStyleTag({ content: scene.css });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(look === "glass" ? 2500 : 1300);

  let clip;
  if (scene.of) {
    const { pad = 16 } = scene;
    const box = () => page.locator(scene.of).first().boundingBox();
    const dialog = scene.of.includes("dialog");
    for (let i = 0; i < 4 && !dialog; i++) {
      const extra = Math.round((await box()).width - (scene.width - 2 * pad));
      if (extra <= 0) break;
      await page.setViewportSize({ width: page.viewportSize().width - extra, height: viewport.height });
      await page.waitForTimeout(400);
    }
    const { x, y, width } = await box();
    // A dialog's width depends on the theme: the same shape, resized below.
    const w = dialog ? width : scene.width;
    clip = { x: Math.max(0, x + (width - w) / 2), y: y - pad, width: w, height: (w * scene.height) / scene.width };
  }
  const png = await page.screenshot({ clip });
  const dir = `${ROOT}public/landing/${look.replace(/-.*/, "")}-${theme}`;
  await mkdir(dir, { recursive: true });
  const { width, height, size } = await sharp(png).resize(scene.of ? { width: scene.width * 1.5, height: scene.height * 1.5, fit: "fill" } : {}).png({ palette: true, quality: 85, effort: 10 }).toFile(`${dir}/${name}.png`);
  console.log(`${look} ${theme} ${name}: ${width} x ${height}, ${Math.round(size / 1024)} KB`);
  await context.close();
}

try {
  // Glass draws with WebGL, which is slow without a graphics card: one at a time.
  const jobs = looks.flatMap((look) => ["light", "dark"].flatMap((theme) => scenes.map((s) => [look, theme, s])));
  const work = async () => { while (jobs.length) await shoot(...jobs.shift()); };
  await Promise.all(Array.from({ length: looks.includes("glass") ? 1 : 4 }, work));
} finally {
  await browser.close();
  await server.close();
}
