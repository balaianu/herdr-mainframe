// node --test agent-glyph.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { functionsFrom } from "../../../../docs/tests/mod-view.mjs";

test("a change of state animates once and ends; a first sight doesn't", () => {
  const { changed } = functionsFrom(new URL("./agent-glyph.js", import.meta.url), { shared: () => undefined }, ["GLYPHS", "glyphsOn", "changed"]);
  const jobs = [];
  const cx = { notify() {}, timer: { every: (_ms, fn) => { const job = { fn, live: true }; jobs.push(job); return { cancel: () => { job.live = false; } }; } } };
  const view = {};
  const seen = (state) => changed(view, "t1", state, cx);
  assert.equal(seen("working"), undefined);
  assert.equal(seen("blocked").from, "working");
  assert.equal(seen("done").from, "blocked");
  assert.equal(jobs[0].live, false, "an interrupted move stops its timer");
  for (let i = 0; i < 100 && jobs[1].live; i++) jobs[1].fn(cx);
  assert.equal(jobs[1].live, false);
  assert.equal(seen("done"), undefined);
});
