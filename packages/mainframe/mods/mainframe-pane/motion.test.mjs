import test from "node:test";
import assert from "node:assert/strict";
import { functionsFrom } from "../../../../docs/tests/mod-view.mjs";

const load = (host = {}) => functionsFrom(new URL("./motion.js", import.meta.url),
  { checking: () => false, window: () => ({ visible: true }), layoutOptions: () => ({}), ...host }, ["scrambled", "decode"]);
function clock() {
  const due = [];
  return { cx: { notify() {}, timer: { every: (_ms, fn) => { const job = { fn, live: true, cancel() { job.live = false; } }; due.push(job); return job; } } },
    running: () => due.filter((job) => job.live).length, tick() { for (const job of due) if (job.live) job.fn(this.cx); } };
}

test("a scrambled text keeps its length and its separators, and settles from the left", () => {
  const { scrambled } = load();
  assert.equal(scrambled("~/dev/app", 0, () => 0), "~/AAA/AAA");
  assert.equal(scrambled("~/dev/app", 0.5, () => 0), "~/deA/AAA".replace("deA", "deA"));
  assert.equal(scrambled("~/dev/app", 1, () => 0), "~/dev/app");
});

test("only a change is decoded, and its timer ends", () => {
  const { decode } = load(), view = {}, time = clock();
  assert.equal(decode(view, "k", "main", time.cx), "main");
  assert.equal(time.running(), 0, "the first text is no news");
  decode(view, "k", "topic", time.cx);
  decode(view, "k", "other", time.cx);
  assert.equal(time.running(), 1, "a second change replaces the first");
  for (let i = 0; i < 7; i++) time.tick();
  assert.equal(time.running(), 0);
  assert.equal(decode(view, "k", "other", time.cx), "other");
});

for (const [name, host] of [["hidden window", { window: () => ({ visible: false }) }], ["quiet HUD", { layoutOptions: () => ({ hud: "quiet" }) }]]) {
  test(`nothing moves in a ${name}`, () => {
    const { decode } = load(host), view = {}, time = clock();
    decode(view, "k", "main", time.cx);
    assert.equal(decode(view, "k", "topic", time.cx), "topic");
    assert.equal(time.running(), 0);
  });
}

test("a handoff has a direction only between two panes of the tab", () => {
  const { heading } = functionsFrom(new URL("./main.js", import.meta.url), { View: class {} }, ["heading"]);
  const panes = ["a", "b", "c"].map((pane) => ({ pane }));
  assert.deepEqual([heading(panes, "a", "c"), heading(panes, "c", "b"), heading(panes, undefined, "b"), heading(panes, "gone", "b"), heading(panes, "b", "b")], [true, false, null, null, null]);
});
