// node --test strip.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { events, view } from "../../../../docs/tests/mod-view.mjs";

test("a read refused while the window is hidden is asked for again on the next draw", async () => {
  let visible = false, reads = 0;
  const node = new Proxy({}, { get: () => () => node });
  const strip = view(new URL("./main.js", import.meta.url), {
    shared: () => undefined, checking: () => false, appHome: () => "/app", window: () => ({ visible }),
    exec: async () => { reads++; return { code: 0, stdout: '{"buckets":[1]}' }; },
    div: () => node, h_flex: () => node,
  });
  const { cx, settle } = events();
  strip.burnGraph({}, cx);
  visible = true;
  strip.burnGraph({}, cx);
  strip.burnGraph({}, cx);
  await settle();
  assert.equal(reads, 1);
});
