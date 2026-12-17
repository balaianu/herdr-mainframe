import test from "node:test";
import assert from "node:assert/strict";
import { view } from "../../../../docs/tests/mod-view.mjs";

const source = name => new URL(`./${name}.js`, import.meta.url);

// The window-end contract: x ends the music, everything else keeps it.
// mpv and spotify_player live in herdr-core, so minimise/replacement/app-quit
// must not kill them — only the deliberate x may. close() reads the flag the
// x gesture sets, so the order of the two calls is the invariant.
function setup() {
  const calls = [];
  const store = {};
  const host = {
    props: () => ({ overlay: "ov1" }),
    closeOverlay: () => calls.push("closeOverlay"),
    exec: async (cmd, args) => { calls.push(args?.some(a => String(a).includes("quit")) ? "quit-mpv" : "exec"); return { code: 0, stdout: "" }; },
    stopSpotify: () => { calls.push("stopSpotify"); return null; },
    localStorage: {
      getItem: k => store[k] ?? null,
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: k => { delete store[k]; },
    },
  };
  const v = view(source("main"), host);
  v.isStore = false;
  v.engine = "mpv";
  return { v, calls, store };
}

test("x (closeWindow) ends the music: mpv quit and spotify stopped", async () => {
  const { v, calls } = setup();
  v.closeWindow();
  await v.close();
  assert.ok(calls.includes("closeOverlay"));
  assert.ok(calls.includes("quit-mpv"), "x must quit mpv");
  assert.ok(calls.includes("stopSpotify"), "x must stop spotify_player");
});

test("minimise keeps the music: window closes, nothing is ended", async () => {
  const { v, calls } = setup();
  v.minimize();
  await v.close();
  assert.ok(calls.includes("closeOverlay"), "the window still closes");
  assert.ok(!calls.includes("quit-mpv"), "minimise must not quit mpv");
  assert.ok(!calls.includes("stopSpotify"), "minimise must not stop spotify_player");
});

test("a non-deliberate teardown (replace, layout switch, app quit) keeps the music", async () => {
  const { v, calls } = setup();
  await v.close(); // no gesture ran first — no flag
  assert.ok(!calls.includes("quit-mpv"));
  assert.ok(!calls.includes("stopSpotify"));
});

test("minimise in Spotify mode leaves the engine for one reopen; mpv mode does not", () => {
  const { v, store } = setup();
  v.engine = "spotify";
  v.minimize();
  assert.equal(store.engine, "spotify");
  const plain = setup();
  plain.v.minimize();
  assert.equal(plain.store.engine, undefined, "mpv is the default — nothing to remember");
});

test("the store window never ends anything", async () => {
  const { v, calls } = setup();
  v.isStore = true;
  v.closeWindow();
  await v.close();
  assert.ok(!calls.includes("quit-mpv"));
  assert.ok(!calls.includes("stopSpotify"));
});
