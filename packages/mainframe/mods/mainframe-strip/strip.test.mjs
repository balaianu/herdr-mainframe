// node --test strip.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { events, functionsFrom, view } from "../../../../docs/tests/mod-view.mjs";
import { endings } from "./endings.js";
import { logged, stretches } from "./tape.js";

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
const strip = (extra = {}) => view(new URL("./main.js", import.meta.url), { shared: () => undefined, checking: () => false, MF_VERSION, logged: () => [], agents: () => [], endings, localStorage: { getItem: () => null, setItem() {} }, ...extra });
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

test("what brought the readout up has the word; a click gets any that fits", () => {
  const at = new Date(2026, 5, 10, 10), calm = { why: null, word: null, at, working: 0, done: 0 };
  assert.deepEqual(endings(null, { ...calm, why: "back", done: 2 }), ["2 FINISHED WHILE YOU WERE OUT"]);
  assert.ok(endings({ disk: 97 }, { ...calm, why: "back" }).includes("WELCOME BACK"));
  assert.deepEqual(endings({ disk: 97 }, { ...calm, why: "hour", word: "CONSIDER LUNCH" }), ["CONSIDER LUNCH"]);
  assert.ok(endings(null, calm).includes("NOMINAL"), "no readings, nothing special");
  assert.deepEqual(endings({ disk: 97, cpu: 20, temp: 60, more: {} }, { ...calm, working: 3, word: "CONSIDER LUNCH" }),
    ["CONSIDER LUNCH", "DISK WANTS A DIET", "DELETE SOMETHING", "3 MINDS AT WORK"]);
});

test("the readout comes up by itself after time away, seldom, and never over a question", () => {
  const shown = [];
  let now = new Date(2026, 5, 10, 10).getTime(), active = true, list = [];
  class Clock extends Date { constructor(...a) { super(...(a.length ? a : [now])); } static now() { return now; } }
  const mod = strip({ window: () => ({ active, visible: true }), agents: () => list, Date: Clock }), { cx } = clockwork();
  mod.boot = null; mod.startDump = (_cx, why) => shown.push(why);
  const away = (minutes) => { active = false; mod.presence(cx); now += minutes * 60_000; active = true; mod.presence(cx); };
  mod.presence(cx); away(5);
  assert.deepEqual(shown, [], "a short absence");
  away(11);
  assert.deepEqual(shown, ["back"]);
  away(11);
  assert.deepEqual(shown, ["back"], "too soon after the last");
  now += 20 * 60_000; list = [{ status: "blocked" }]; away(11);
  assert.deepEqual(shown, ["back"], "an agent is waiting");
  list = []; now = new Date(2026, 5, 10, 12, 1).getTime(); mod.presence(cx);
  assert.deepEqual(shown, ["back", "hour"]);
});

test("the end of a long shift is marked, a short one is not", () => {
  let now = 1e12;
  class Clock extends Date { static now() { return now; } }
  for (const [minutes, expected] of [[2, []], [12, ["quiet"]]]) {
    const shown = [], mod = strip({ Date: Clock }), { cx, fire } = clockwork();
    mod.announce = (why) => shown.push(why);
    mod.watch(agent("working"), cx); now += minutes * 60_000; mod.watch(agent("idle"), cx);
    fire(5000); fire(3400);
    assert.deepEqual(shown, expected);
  }
});

test("the tape keeps one entry per change, and each stretch shows the most that went on in it", () => {
  const list = (...statuses) => statuses.map((status) => ({ status }));
  let log = logged([], list("working", "idle"), 0);
  assert.equal(logged(log, list("idle", "working"), 10), log, "the same counts are no change");
  log = logged(log, list("working", "working"), 40);
  log = logged(log, list("blocked", "idle"), 60);
  assert.deepEqual(stretches(log, 100, 5), [{ work: 1, wait: 0 }, { work: 1, wait: 0 }, { work: 2, wait: 0 }, { work: 0, wait: 1 }, { work: 0, wait: 1 }]);
  const later = logged(log, list("idle"), 13 * 3600_000);
  assert.deepEqual(later.map((e) => e.at), [60, 13 * 3600_000], "the state that still held twelve hours ago stays");
});

test("heat is nothing at rest and full only at the best rate", () => {
  const { heatOf } = functionsFrom(new URL("./main.js", import.meta.url), { View: class {} }, ["heatOf"]);
  assert.deepEqual([heatOf(0, 4e6), heatOf(1, 4e6), heatOf(2e6, 4e6), heatOf(4e6, 4e6), heatOf(9e6, 4e6), heatOf(1e5, 0)], [0, 1, 2, 4, 4, 1]);
});
