import assert from "node:assert/strict";
import { test } from "node:test";
import { NOW, TODAY, openApp } from "./app.js";

const FLAT = "New flat";
const checkbox = (where, title) => where.getByRole("checkbox", { name: `Mark "${title}"` });
const panel = (page, title) => page.locator("section").filter({ has: page.getByRole("heading", { name: title }) }).last();

// Waits until `check()` holds.
async function until(check, what) {
  for (let i = 0; i < 80; i++) {
    if (await check()) return;
    await new Promise((r) => { setTimeout(r, 50); });
  }
  assert.fail(`Never happened: ${what}`);
}

test("add a task, tick it, undo", async () => {
  const { page, task, close } = await openApp("#/scheduled");
  await page.getByPlaceholder(/^Add a task/).fill("Buy stamps");
  await page.keyboard.press("Enter");
  await checkbox(page, "Buy stamps").waitFor();
  assert.equal(task("Buy stamps").date, TODAY);

  await checkbox(page, "Buy stamps").click();
  await until(() => task("Buy stamps").completed, "the tick is saved");
  await page.getByRole("checkbox", { name: 'Mark "Buy stamps" not done' }).waitFor();

  await page.locator("h1").click();
  await page.keyboard.press("Control+z");
  await until(() => !task("Buy stamps").completed, "the tick is undone");
  await page.getByRole("checkbox", { name: 'Mark "Buy stamps" done' }).waitFor();
  await close();
});

test("delete a task and take it back", async () => {
  const { page, task, close } = await openApp("#/scheduled");
  await page.getByText("Reply to Noor about Saturday").click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await until(() => !task("Reply to Noor about Saturday"), "it's deleted");
  await page.locator(".toast").getByRole("button", { name: "Undo" }).click();
  await checkbox(page, "Reply to Noor about Saturday").waitFor();
  assert.ok(task("Reply to Noor about Saturday"));
  await close();
});

test("move a task to another day", async () => {
  const { page, task, close } = await openApp("#/scheduled");
  await page.getByText("Reply to Noor about Saturday").click();
  await page.getByRole("button", { name: "Edit details" }).click();
  await page.getByRole("button", { name: /^Start → Due/ }).click();
  await page.getByRole("button", { name: "Fri 12 Mar" }).click();
  await page.getByRole("button", { name: "Apply" }).click();
  await until(() => task("Reply to Noor about Saturday").date === "2027-03-12", "the new day is saved");
  assert.equal(task("Reply to Noor about Saturday").end_date, "2027-03-12");
  await page.keyboard.press("Escape");
  await panel(page, "Upcoming").getByText("Reply to Noor about Saturday").waitFor();
  await close();
});

test("a task without a date stays in reach", async () => {
  const { page, task, close } = await openApp("#/scheduled");
  await page.getByText("Reply to Noor about Saturday").click();
  await page.getByRole("button", { name: "Edit details" }).click();
  await page.getByRole("button", { name: /^Start → Due/ }).click();
  await page.getByRole("button", { name: "Clear" }).click();
  await page.getByRole("button", { name: "Apply" }).click();
  await until(() => task("Reply to Noor about Saturday").date === null, "the dates are cleared");
  await page.keyboard.press("Escape");
  await panel(page, "No date").getByText("Reply to Noor about Saturday").waitFor();

  await page.goto(`${page.url().split("#")[0]}#/search/Noor`);
  await page.locator(".result", { hasText: "Reply to Noor" }).click();
  await page.getByRole("dialog").getByText("Reply to Noor about Saturday").waitFor();
  await close();
});

for (const [look, count] of [["stone", ".calm-progress strong"], ["cozy-scarf", ".calm-progress strong"], ["relief", ".dial"], ["clay", ".day-balls-count strong"]]) {
  test(`${look}: a late task that's ticked counts as done`, async () => {
    const { page, close } = await openApp("#/", { look });
    const done = async () => Number((await page.locator(count).first().innerText()).match(/\d+/)[0]);
    await page.waitForLoadState("networkidle"); // the count goes up as each list loads
    const before = await done();
    await checkbox(page, "Return the library books").click();
    await until(async () => (await done()) === before + 1, "one more done");
    await close();
  });
}

test("a tick in a starred project shows under Coming up too", async () => {
  const { page, close } = await openApp("#/", {
    change: (tables) => { tables.projects.find((p) => p.name === FLAT).created_at = NOW; },
  });
  const starred = page.locator(".project-card", { hasText: FLAT });
  await checkbox(starred, "Book the van").click();
  await page.locator(".today-rail .done", { hasText: "Book the van" }).waitFor();
  await close();
});

test("Launched counts as done everywhere on Today", async () => {
  const { page, task, close } = await openApp("#/");
  const all = page.locator(".tally strong").first();
  await until(async () => parseInt(await all.innerText(), 10) > 0, "the total has loaded"); // it's 0 until then
  const before = parseInt(await all.innerText(), 10);
  const row = page.locator(".day-page li", { hasText: "Timer keeps running" });
  await row.getByRole("button", { name: /^Status/ }).click();
  await page.getByRole("option", { name: "Launched" }).click();
  await until(() => task("Timer keeps running when the phone locks").completed, "it's finished");
  await until(async () => parseInt(await all.innerText(), 10) === before + 1, "the total goes up");
  await close();
});

test("the sidebar follows a project's star", async () => {
  const { page, close } = await openApp("#/projects");
  const inSidebar = page.locator(".spine").getByRole("link", { name: "Spanish, properly" });
  assert.equal(await inSidebar.count(), 0);
  await page.locator("main").getByRole("link", { name: /Spanish, properly/ }).first().click();
  await page.locator("main").getByRole("button", { name: /^Star/ }).click();
  await inSidebar.waitFor();
  await close();
});

test("History shows a routine's notes", async () => {
  const { page, close } = await openApp("#/history", {
    change: (tables) => { tables.daily_routine_history.forEach((r) => { r.next_day_reminder = "Start with the bug."; }); },
  });
  await page.locator(".day").first().click();
  await page.getByText("Phone in the other room.").first().waitFor();
  await page.getByText("Start with the bug.").first().waitFor();
  await close();
});

test("a long Upcoming starts with what's next", async () => {
  const { page, close } = await openApp("#/scheduled", {
    change: (tables) => {
      const like = tables.scheduled_tasks.find((t) => t.title === "Dentist");
      const far = Array.from({ length: 300 }, (_, i) => ({ ...like, id: `far-${i}`, title: `Far ${i}`, date: "2028-01-01", due_date: "2028-01-01" }));
      tables.scheduled_tasks.unshift(...far);
    },
  });
  await panel(page, "Upcoming").getByText("Dentist").waitFor();
  await close();
});

test("a list that can't load says so, and can try again", async () => {
  let down = true;
  const { page, close } = await openApp("#/reminders", { fails: ({ url }) => down && url.pathname.endsWith("/todos") });
  await page.getByText("Couldn't load this.").waitFor();
  assert.equal(await page.getByText("No open reminders").count(), 0);
  down = false;
  await page.getByRole("button", { name: "Try again" }).click();
  await checkbox(page, "Look up night trains to Lisbon").waitFor();
  await close();
});

test("a search that fails doesn't say nothing matches", async () => {
  let down = true;
  const { page, close } = await openApp("#/search/library", { fails: ({ url }) => down && url.searchParams.has("title") });
  await page.getByText("Couldn't load this.").waitFor();
  down = false;
  await page.getByRole("button", { name: "Try again" }).click();
  await page.locator(".result", { hasText: "Return the library books" }).waitFor();
  await close();
});

test("a tick that can't be saved is put back", async () => {
  const { page, close } = await openApp("#/scheduled", { fails: ({ method }) => method === "PATCH" });
  await checkbox(page, "Reply to Noor about Saturday").click();
  await page.locator(".toast").first().waitFor();
  await page.getByRole("checkbox", { name: 'Mark "Reply to Noor about Saturday" done' }).waitFor();
  await close();
});

// Where the pill behind the open page is drawn, against where that page's link is.
const pillIsBehind = (page, list, link) => page.evaluate(([list, link]) => {
  const pill = document.querySelector(`${list} > .stretch-highlight`), to = document.querySelector(`${list} > ${link}`).getBoundingClientRect();
  const around = pill.getBoundingClientRect();
  const [top, right, bottom, left] = getComputedStyle(pill).clipPath.match(/inset\((.*?) round/)[1].split(" ").map(parseFloat).reduce((v, x, i, all) => (i ? v : [all[0], all[1] ?? all[0], all[2] ?? all[0], all[3] ?? all[1] ?? all[0]]), null);
  return getComputedStyle(pill).opacity === "1" && [around.top + top - to.top, around.bottom - bottom - to.bottom, around.left + left - to.left, around.right - right - to.right].every((d) => Math.abs(d) < 1);
}, [list, link]);

test("glass: the sidebar's highlight ends behind the open page, also when you change your mind", async () => {
  const { page, close } = await openApp("#/", { look: "glass", motion: true });
  const pages = page.locator(".spine-nav");
  await until(() => pillIsBehind(page, ".spine-nav", "[href='#/dashboard']"), "it starts behind Today");
  await pages.getByRole("link", { name: "History" }).click();
  await pages.getByRole("link", { name: "Daily" }).click();
  await until(() => pillIsBehind(page, ".spine-nav", "[href='#/daily']"), "it's behind Daily");
  assert.equal(await page.locator(".spine-starred > .stretch-highlight").evaluate((e) => getComputedStyle(e).opacity), "0");
  await page.getByRole("link", { name: "Search" }).first().click();
  await until(() => page.locator(".spine-nav > .stretch-highlight").evaluate((e) => getComputedStyle(e).opacity === "0"), "it's gone on a page that isn't listed");
  await close();
});

test("glass: on a phone More slides in from the left and out again", async () => {
  const { page, close } = await openApp("#/", { look: "glass", phone: true, motion: true });
  const menu = page.getByRole("dialog", { name: "More" });
  await page.getByRole("button", { name: "More" }).tap();
  await until(async () => Math.abs((await menu.boundingBox())?.x - 10) < 0.5, "it's in its place");
  assert.equal(await menu.evaluate((e) => getComputedStyle(e).outlineStyle), "none");
  await page.keyboard.press("Escape");
  await menu.waitFor({ state: "detached" });
  await page.getByRole("button", { name: "More" }).tap();
  await menu.getByRole("link", { name: "Notes" }).tap();
  await menu.waitFor({ state: "detached" });
  await page.getByRole("heading", { level: 1, name: "Notes" }).waitFor();
  await until(() => pillIsBehind(page, ".tabbar-row", "button"), "the highlight is behind More");
  await close();
});

// A finger over the screen, from one place by so much, let go after `hold` ms.
async function swipe(page, { x = 300, y = 300, by = 0, down = 0, hold = 0 }) {
  const touch = await page.context().newCDPSession(page);
  const send = (type, touchPoints) => touch.send("Input.dispatchTouchEvent", { type, touchPoints });
  await send("touchStart", [{ x, y }]);
  for (let i = 1; i <= 8; i++) { await send("touchMove", [{ x: x + (by * i) / 8, y: y + (down * i) / 8 }]); await page.waitForTimeout(16); }
  await page.waitForTimeout(hold);
  await send("touchEnd", []);
}
const opens = (page, route) => until(() => page.url().endsWith(`#/${route}`), `it opens ${route}`);

for (const look of ["glass", "planner"]) {
  test(`${look}: on a phone a swipe turns to the next page and back`, async () => {
    const { page, close } = await openApp("#/scheduled", { look, phone: true, motion: true });
    await swipe(page, { by: -200 });
    await opens(page, "projects");
    await until(async () => await page.locator("main").count() === 1, "the old page is gone");
    assert.equal(await page.locator("main").evaluate((e) => e.style.translate), "");
    await swipe(page, { x: 90, by: 200 });
    await opens(page, "scheduled");
    await until(async () => await page.locator("main").count() === 1, "the old page is gone");
    // Not far enough, or up and down: it stays.
    await swipe(page, { by: -60, hold: 300 });
    await swipe(page, { y: 500, by: -40, down: -250 });
    await page.waitForTimeout(400);
    assert.match(page.url(), /#\/scheduled$/);
    await until(() => page.evaluate(() => scrollY > 50), "it scrolled");
    await close();
  });
}

test("on a phone the project board keeps its own swipe", async () => {
  const { page, close } = await openApp("#/scheduled", { phone: true, motion: true });
  await page.evaluate(() => { location.hash = "#/projects"; });
  await page.locator("main").getByRole("link", { name: /Sourdough timer/ }).first().tap();
  await page.getByText("Board", { exact: true }).first().tap();
  const board = page.locator(".board");
  await board.scrollIntoViewIfNeeded();
  const { y } = await board.boundingBox();
  const url = page.url();
  await swipe(page, { y: y + 60, by: -200 });
  await until(() => board.evaluate((e) => e.scrollLeft > 20), "the board scrolled");
  assert.equal(page.url(), url);
  await close();
});

test("glass: on a phone a task comes up from the bottom and goes down again", async () => {
  const { page, close } = await openApp("#/scheduled", { look: "glass", phone: true, motion: true });
  await page.getByText("Reply to Noor about Saturday").first().tap();
  const dialog = page.locator(".modal");
  await until(async () => { const b = await dialog.boundingBox(); return Math.abs(b.y + b.height - 790) < 0.5; }, "it's in its place");
  await dialog.getByRole("button", { name: "Close" }).tap();
  await page.locator(".modal-backdrop.leaving").waitFor();
  assert.equal(await page.getByRole("dialog").count(), 0, "out of reach while it leaves");
  await dialog.waitFor({ state: "detached" });
  assert.equal(await page.evaluate(() => document.body.classList.contains("modal-open")), false);
  await close();
});

test("glass: the tab bar folds into one icon while you scroll down", async () => {
  const { page, close } = await openApp("#/scheduled", { look: "glass", phone: true, motion: true });
  const bar = page.locator(".tabbar");
  const width = async () => Math.round((await bar.boundingBox()).width);
  const tab = (name) => bar.getByRole("link", { name });
  await swipe(page, { y: 600, down: -350 });
  await until(async () => await width() === 64, "it's as wide as it is high");
  // What is left is the open tab, in the middle.
  const middle = async (l) => { const b = await l.boundingBox(); return b.x + b.width / 2; };
  await until(async () => Math.abs(await middle(bar) - await middle(bar.locator(".tab.active .icon"))) < 1, "the icon is in the middle");
  await page.getByRole("button", { name: "Show the tabs" }).tap();
  await until(async () => await width() === 366, "it's open again");
  await tab("Reminders").tap();
  await opens(page, "reminders");
  await close();
});

test("glass: panes bend what's behind their edges, and only there", async () => {
  const { page, close } = await openApp("#/scheduled", { look: "glass", phone: true });
  // How much is drawn at the edge of a pane and in its middle, 0 to 255.
  const drawn = (pane) => page.evaluate((pane) => {
    const rim = document.querySelector(`${pane} > canvas.bend`);
    if (!rim) return null;
    const at = (x, y) => rim.getContext("2d").getImageData(x, y, 1, 1).data[3];
    return { edge: at(3, 120), middle: at(rim.width >> 1, 120) };
  }, pane);
  await until(async () => (await drawn("main .card"))?.edge > 200, "a card has a bent edge");
  assert.equal((await drawn("main .card")).middle, 0);
  await page.locator(".task-open").first().tap();
  await until(async () => (await drawn(".modal"))?.edge > 200, "a dialog has one too");
  // Glass can't blur the page through a layer with a blur of its own.
  assert.equal(await page.locator(".modal-backdrop").evaluate((e) => getComputedStyle(e).backdropFilter), "none");
  await close();
});

test("a task's status can be changed at once, its other details after the pencil", async () => {
  const { page, task, close } = await openApp("#/scheduled");
  await page.locator("main").getByText("Open the beta to six bakers").first().click();
  const details = page.getByRole("dialog").locator(".task-details");
  await details.getByRole("button", { name: "Status: Building" }).click();
  await page.getByRole("option", { name: "Testing" }).click();
  await until(() => task("Open the beta to six bakers").status === "testing", "the status is saved");
  assert.equal(await details.locator("select, input").count(), 0);
  await details.getByRole("button", { name: "Edit details" }).click();
  await details.getByLabel("Project").selectOption({ label: "New flat" });
  await details.getByRole("button", { name: "Done editing details" }).click();
  await details.getByRole("link", { name: "New flat" }).waitFor();
  assert.equal(await details.locator("select").count(), 0);
  await close();
});

for (const look of ["glass", "planner"]) {
  test(`${look}: on a phone a task first ends at its notes, and scrolls`, async () => {
    const { page, close } = await openApp("#/scheduled", { look, phone: true });
    await page.locator("main").getByText("Open the beta to six bakers").first().tap();
    const dialog = page.getByRole("dialog");
    const box = (l) => l.boundingBox();
    await dialog.getByRole("button", { name: "Show notes" }).waitFor();
    const done = dialog.getByRole("button", { name: "Done", exact: true });
    const screen = page.viewportSize().height;
    await until(async () => { const b = await box(done); return b.y + b.height <= screen; }, "the buttons are on the screen");
    const note = dialog.getByRole("button", { name: "Add note" });
    const first = (await box(dialog)).height;
    assert.ok((await box(note)).y > (await box(done)).y, "the notes start folded");
    // The dialog rises with the finger, its content along with it.
    const touch = await page.context().newCDPSession(page);
    const finger = async (type, y) => {
      await touch.send("Input.dispatchTouchEvent", { type, touchPoints: y ? [{ x: 200, y }] : [] });
      await page.waitForTimeout(150);
    };
    const tops = async () => [(await box(dialog)).y, (await box(dialog.locator(".task-details"))).y];
    await finger("touchStart", 600);
    await finger("touchMove", 560); // past what the browser takes for a tap
    const before = await tops();
    await finger("touchMove", 530);
    const after = await tops();
    await finger("touchEnd");
    for (const i of [0, 1]) assert.ok(Math.abs(before[i] - after[i] - 30) < 2, `30px up, not ${before[i] - after[i]}`);
    assert.ok((await box(dialog)).height > first);
    await swipe(page, { y: 500, down: -250 });
    await until(async () => { const b = await box(note); return b.y + b.height < (await box(done)).y; }, "the notes can be scrolled to");
    await close();
  });
}
