// node --test strip.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { events, functionsFrom, view } from "../../../../docs/tests/mod-view.mjs";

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

// version.js's constant, read from the real file and forwarded into the vm
// hosts — the harness strips main.js's import line, so the name needs a global.
const MF_VERSION = readFileSync(new URL("./version.js", import.meta.url), "utf8").match(/MF_VERSION = "([^"]+)"/)[1];

// Timers run only when the test says so.
function clockwork() {
  const due = [];
  const timer = (ms, fn) => { const job = { ms, fn, live: true }; due.push(job); return { cancel: () => { job.live = false; } }; };
  const cx = { notify() {}, timer: { after: timer, every: timer } };
  return { cx, fire: (ms) => due.filter((j) => j.ms === ms && j.live).forEach((j) => { j.live = false; j.fn(cx); }) };
}
const strip = (extra = {}) => view(new URL("./main.js", import.meta.url), { shared: () => undefined, checking: () => false, MF_VERSION, ...extra });
const agent = (status) => [{ address: "t1", status }];

test("all clear is announced only once working agents have stayed quiet", () => {
  const mod = strip(), { cx, fire } = clockwork();
  mod.watch(agent("idle"), cx);
  fire(5000);
  assert.notEqual(mod.trace?.word, "ALL QUIET", "nothing was working");
  for (const status of ["working", "idle", "working"]) mod.watch(agent(status), cx);
  fire(5000);
  assert.notEqual(mod.trace?.word, "ALL QUIET", "a pause between turns");
  mod.watch(agent("blocked"), cx);
  mod.watch(agent("idle"), cx);
  fire(5000);
  assert.notEqual(mod.trace?.word, "ALL QUIET", "an answered question is not finished work");
  mod.watch(agent("working"), cx);
  mod.watch(agent("idle"), cx);
  fire(5000);
  assert.equal(mod.trace.word, "ALL QUIET");
});

test("a new peak needs a later rate well past the best, and above the floor", () => {
  const mod = strip(), { cx } = clockwork();
  const read = (early, last) => { mod.burn = [...Array(25).fill(early), ...Array(5).fill(last)]; mod.overdrive(cx); return Boolean(mod.record); };
  mod.peak = null;
  assert.equal(read(0, 9e6), false, "the first reading only sets the bar");
  assert.equal(read(0, 9.5e6), false, "inside the margin");
  assert.equal(read(0, 12e6), true);
  mod.record = false;
  mod.peak = 1000;
  assert.equal(read(0, 5000), false, "under the floor");
});

test("the local readout leaves out what the computer can't report", () => {
  const { localLine } = functionsFrom(new URL("./main.js", import.meta.url), { View: class {}, MF_VERSION }, ["localLine"]);
  const more = { ramUsed: 2 ** 33, ramTotal: 2 ** 34, uptime: 90_000 };
  assert.equal(localLine({ cpu: 6.4, gpu: null, ram: 50, disk: 97, temp: null, watts: 39.1, more }), `LOCAL // v${MF_VERSION} · CPU 6% · RAM 8.0/16.0G · DISK 97% · 39W · UP 1d1h`);
  assert.equal(localLine(null), `LOCAL // v${MF_VERSION} · NO READING`);
});

test("the readout's parting word follows the hour", () => {
  const { salute } = functionsFrom(new URL("./main.js", import.meta.url), { View: class {} }, ["salute"]);
  assert.deepEqual([23, 3, 6, 12, 14, 20, 21].map(salute), ["CONSIDER SLEEP", "CONSIDER SLEEP", null, "CONSIDER LUNCH", null, "CONSIDER DINNER", null]);
});

test("the click's read shortens the sample and scales the power to match", () => {
  const { quick } = functionsFrom(new URL("./main.js", import.meta.url), { View: class {} }, ["quick"]);
  const script = readFileSync(new URL("./parse.js", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  const out = quick(script);
  assert.ok(out.includes("sleep 0.2\n") && !out.includes("sleep 1\n"));
  assert.ok(out.includes("($2-$1)/2e5") && !out.includes("($2-$1)/1e6"));
});

test("Windows outside WSL is read without sh", async () => {
  const mod = strip({
    window: () => ({ platform: "windows" }), settings: () => ({ wsl: false }),
    exec: () => assert.fail("no sh on Windows"),
    detect: async () => ({ os: "windows" }),
    read: async () => ({ cpu: 7, gpu: null, ram: 40, disk: 50, temp: null, watts: null, more: { uptime: 3600 } }),
  });
  const { cx, settle } = events();
  cx.timer.every = () => ({ cancel() {} });
  cx.timer.after = () => ({ cancel() {} });
  mod.startDump(cx);
  await settle();
  assert.match(mod.line, /^LOCAL \/\/ v\d+\.\d+\.\d+ · CPU 7% · RAM 40% · DISK 50% · UP 1h00m/);
});
