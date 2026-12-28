import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

globalThis.document ??= { addEventListener() {} }; // deviceCache.js listens for the page closing
const { clearLoaderCache, open, patch, reload, subscribe, view } = await import("../../src/lib/live.js");

// A load that answers when told to.
function loads() {
  const waiting = [];
  const load = () => new Promise((resolve) => waiting.push(resolve));
  return { load, waiting, answer: async (data) => { waiting.shift()(data); await new Promise(setImmediate); } };
}

beforeEach(() => clearLoaderCache());

test("two that show the same key share one request and one copy", async () => {
  const { load, waiting, answer } = loads();
  const seen = [0, 0];
  const stops = seen.map((_, i) => subscribe("tasks", () => { seen[i]++; }));
  open("tasks", load);
  open("tasks", load);
  assert.equal(waiting.length, 1);
  await answer([1]);
  assert.deepEqual(view("tasks").data, [1]);
  patch("tasks", (list) => [...list, 2]);
  assert.deepEqual(view("tasks").data, [1, 2]);
  assert.deepEqual(seen, [2, 2]);
  stops.forEach((stop) => stop());
});

test("a load from before a change doesn't undo it", async () => {
  const { load, answer } = loads();
  const stop = subscribe("tasks", () => {});
  open("tasks", load);
  await answer(["open"]);
  reload("tasks"); // on its way...
  const saved = patch(/^tasks$/, () => ["done"], { saving: true });
  saved();
  await answer(["open"]); // ...with what was there before the change
  assert.deepEqual(view("tasks").data, ["done"]);
  reload("tasks");
  await answer(["open"]); // one from after it is right
  assert.deepEqual(view("tasks").data, ["open"]);
  stop();
});

test("a change that failed to save isn't repeated", async () => {
  const { load, answer } = loads();
  const stop = subscribe("tasks", () => {});
  open("tasks", load);
  await answer(["open"]);
  patch("tasks", () => ["done"], { saving: true })(false);
  reload("tasks");
  await answer(["open"]);
  assert.deepEqual(view("tasks").data, ["open"]);
  stop();
});

test("a first load that fails says so; a later one keeps what was there", async () => {
  const { load, answer } = loads();
  const stop = subscribe("tasks", () => {});
  open("tasks", load);
  await answer(null);
  assert.ok(view("tasks").failed);
  reload("tasks");
  await answer([1]);
  reload("tasks");
  await answer(null);
  assert.deepEqual([view("tasks").data, view("tasks").failed], [[1], false]);
  stop();
});
