import test from "node:test";
import assert from "node:assert/strict";
import { functionsFrom } from "../../../../docs/tests/mod-view.mjs";

const { notes } = functionsFrom(new URL("./liner.js", import.meta.url), {}, ["notes"]);
const now = new Date(2026, 5, 10, 14, 58, 30), song = { loaded: true, playing: true, time: 60, length: 240, volume: 70 };

test("the line says what is left and when it ends, across the hour", () => {
  assert.equal(notes(song, now).facts, "3:00 LEFT · ENDS 15:01");
  assert.equal(notes({ ...song, length: 7260, more: 4 }, now).facts, "2:00:00 LEFT · ENDS 16:58 · 4 TO GO");
  assert.equal(notes({ ...song, playing: false }, now).facts, "HELD AT 1:00 · 3:00 LEFT");
  assert.equal(notes({ loaded: false }, now).facts, "NO SIGNAL");
});

test("a stream has no end, however its player reports it", () => {
  for (const length of [undefined, -1, 0, 9223372036]) {
    const said = notes({ ...song, length }, now);
    assert.equal(said.facts, "ON AIR 1:00");
    assert.equal(said.words.join(), "NO END IN SIGHT");
  }
});
