// Runs the built app in a browser on a Supabase stand-in that saves
// (scripts/stand-in/supabase.mjs), so the tests use it the way you do and
// can look at what was saved.
//
// Needs Playwright, which isn't in package.json because nothing else does:
//   npm i --no-save playwright && npx playwright install chromium
import { mkdtemp, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before } from "node:test";
import { fileURLToPath } from "node:url";
import { build, preview } from "vite";
import { NOW, TABLES, session } from "../../scripts/landing-shots/sample.mjs";
import { STAND_IN_ENV, connectStandIn, createStandIn } from "../../scripts/stand-in/supabase.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const root = fileURLToPath(new URL("../..", import.meta.url));

let outDir, server, browser;
before(async () => {
  Object.assign(process.env, STAND_IN_ENV);
  outDir = await mkdtemp(join(tmpdir(), "todo-app-"));
  await build({ root, logLevel: "error", build: { outDir, minify: false, chunkSizeWarningLimit: 5000 } });
  server = await preview({ root, logLevel: "error", build: { outDir }, preview: { port: 5290 } });
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  await server?.close();
  await rm(outDir, { recursive: true, force: true });
});

export { NOW };
export const TODAY = NOW.slice(0, 10);

// Opens a page of the app: { page, db, task(title) }.
// - hash: which page. look: which theme.
// - phone: on a small touch screen. motion: with animations.
// - change(tables): prepares the sample data. fails(request): requests that fail.
export async function openApp(hash, { look = "planner", phone = false, motion = false, change, fails } = {}) {
  const context = await browser.newContext({
    viewport: phone ? { width: 390, height: 800 } : { width: 1280, height: 900 }, isMobile: phone, hasTouch: phone,
    reducedMotion: motion ? "no-preference" : "reduce", timezoneId: "UTC", locale: "en-GB",
  });
  // Without a graphics card the glass library needs 5 s for its first draw.
  context.setDefaultTimeout(look === "glass" ? 25000 : 8000);
  await context.addInitScript((l) => localStorage.setItem("look", l), look);
  const tables = structuredClone(TABLES);
  change?.(tables);
  const db = createStandIn(tables, { now: () => new Date(`${NOW}Z`) });
  await connectStandIn(context, db, session, { fails });
  const page = await context.newPage();
  await page.clock.install({ time: new Date(`${NOW}Z`) });
  await page.goto(server.resolvedUrls.local[0] + hash);
  await page.locator("main h1").first().waitFor();
  return { page, db, task: (title) => db.rows("scheduled_tasks").find((t) => t.title === title), close: () => context.close() };
}
