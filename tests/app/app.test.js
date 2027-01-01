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
