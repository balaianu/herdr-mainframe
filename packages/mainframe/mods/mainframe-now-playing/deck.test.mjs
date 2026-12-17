import test from "node:test";
import assert from "node:assert/strict";
import { functionsFrom } from "../../../../docs/tests/mod-view.mjs";

const source = name => new URL(`./${name}.js`, import.meta.url);
const SOCK = "/home/user/.cache/mainframe-player/mpv.sock";

// The deck-identification invariant: clicking the strip opens mainframe-player only
// when the shown mpv is the deck's OWN mpv — the one binding its IPC socket.
// A user's own mpv must never match, or the strip would hijack it.
function predicate() {
  // main.js's class body never runs here; View exists only so the class
  // definition evaluates. Only the pure export is extracted.
  return functionsFrom(source("main"), { View: class {} }, ["isDeckMpv"]);
}

test("the deck's own mpv matches — exact spawn argv", () => {
  const { isDeckMpv } = predicate();
  const argv = ["mpv", "--idle=yes", "--no-video", "--no-terminal", "--force-window=no",
    `--input-ipc-server=${SOCK}`, "--volume=70"].join("\0") + "\0";
  assert.equal(isDeckMpv(argv, SOCK), true);
});

test("a user's own mpv never matches", () => {
  const { isDeckMpv } = predicate();
  const plain = ["mpv", "--idle=yes", "/music/aabbccddeem.flac"].join("\0") + "\0";
  assert.equal(isDeckMpv(plain, SOCK), false);
  const ownSocket = ["mpv", "--input-ipc-server=/tmp/my-own-mpv.sock"].join("\0") + "\0";
  assert.equal(isDeckMpv(ownSocket, SOCK), false);
});

test("near-miss sockets do not match — no substring traps", () => {
  const { isDeckMpv } = predicate();
  const longer = ["mpv", `--input-ipc-server=${SOCK}2`].join("\0") + "\0";
  assert.equal(isDeckMpv(longer, SOCK), false);
  const asArgument = ["mpv", `--input-ipc-server=${SOCK}`, "extra"].join("\0");
  assert.equal(isDeckMpv(asArgument, SOCK), true, "missing trailing NUL still parses");
  const mentionOnly = ["mpv", `/some/log/about${SOCK}`].join("\0") + "\0";
  assert.equal(isDeckMpv(mentionOnly, SOCK), false, "the path inside another argument is not the flag");
});

test("listPlayers carries the pid from the busctl listing", async () => {
  const listing = [
    { name: "org.freedesktop.DBus", pid: null },
    { name: "org.mpris.MediaPlayer2.firefox.instance_1_163", pid: 15311 },
    { name: "org.mpris.MediaPlayer2.mpv", pid: 303695 },
    { name: "org.mpris.MediaPlayer2.mpv.instance-HUlubAQv", pid: 304307 },
    { name: ":1.7480", pid: 303695 },
  ];
  const host = { exec: async () => ({ code: 0, stdout: JSON.stringify(listing), stderr: "" }) };
  const { listPlayers } = functionsFrom(source("mpris"), host, ["listPlayers"]);
  const players = await listPlayers();
  assert.equal(players.length, 3, "only MPRIS names, not unique connection names");
  const mpv = players.find(p => p.bus === "org.mpris.MediaPlayer2.mpv");
  assert.equal(mpv.pid, 303695, "the pid rides along at no extra cost");
  const inst = players.find(p => p.bus.includes("mpv.instance"));
  assert.equal(inst.pid, 304307, "a second mpv takes a random instance suffix — pid matching is mandatory");
});

test("busctl failure throws, not silently empty", async () => {
  const host = { exec: async () => ({ code: 1, stdout: "", stderr: "busctl did not answer" }) };
  const { listPlayers } = functionsFrom(source("mpris"), host, ["listPlayers"]);
  await assert.rejects(listPlayers());
});
