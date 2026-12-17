// mainframe-now-playing — an MPRIS now-playing strip and player for the
// mainframe status row. Linux-native port of the powertools spotify-mini
// concept: where that mod drove the macOS Spotify app through osascript,
// this one speaks the freedesktop MPRIS standard over the session bus,
// covering Spotify desktop, browsers, VLC and any other conforming player.
// Transport is synchronous and authoritative, so the macOS version's
// intent-holding and confirmation machinery is unnecessary by design.
import { View } from "gpui-kit";
import { SliderState } from "gpui-base";
import { appHome, checking, closeOverlay, exec, home, nextCommand, props, readTextFile, run, theme, window } from "herdr";
import * as fs from "fs/promises";
import { listPlayers, readPlayer, control as busControl, setVolume } from "./mpris.js";
import { panel, statusBar } from "./views.js";

const MOD = "mainframe-now-playing";
const transportKeys = ["toggle", "play", "pause", "previous", "next", "louder", "quieter"];
const methods = { play: "Play", pause: "Pause", toggle: "PlayPause", previous: "Previous", next: "Next" };
const message = e => String(e?.message ?? e);

// The deck (mainframe-player) is on the bus too when mpv-mpris is installed.
// Clicking the strip should open the deck itself then, not the generic
// overlay — but only for the deck's OWN mpv, never for one the user started.
// The deck's mpv is whichever mpv process binds the player's own IPC socket:
// that socket is the deck's control channel, so any mpv answering it IS the
// deck's, whoever started it — and no other mpv ever carries it in its argv.
// The path is a contract with mainframe-player/main.js (change both together).
export function isDeckMpv(cmdline, sockPath) {
  // Exact argv element, not a substring: a trailing suffix (mpv.sock2) must not match.
  return cmdline.split("\0").includes("--input-ipc-server=" + sockPath);
}
const deckSock = () => home() + "/.cache/mainframe-player/mpv.sock";
async function deckCheck(pid) {
  if (!pid) return false;
  try {
    const cmdline = await readTextFile("/proc/" + pid + "/cmdline");
    return cmdline ? isDeckMpv(cmdline, deckSock()) : false;
  } catch { return false; } // the process vanished, or no /proc (not Linux) — not the deck either way
}

export default class NowPlaying extends View {
  init(_p, cx) {
    const pr = props() ?? {};
    this.block = pr.statusBlock;
    this.overlay = pr.overlay;
    this.player = { players: [] };
    this.marquees = new Map();
    this.covers = new Map();
    if (!this.block) {
      this.focus = cx.focus_handle();
      this.volume = SliderState.new({ min: 0, max: 100, step: 1, value: 0 });
      this.volume.on("change", (v, cx) => { this.dragVolume = Number(v); cx.notify(); });
      this.volume.on("release", (v, cx) => { this.dragVolume = null; this.applyVolume(cx, Number(v)); });
    }
    if (checking()) return;
    if (!this.block) this.focus.focus();
    this.start(cx);
  }

  start(cx) {
    if (this.polling) return;
    this.polling = true;
    // The in-memory cap forgets earlier runs, so their art is swept by age.
    exec("find", [appHome() + "/data/" + MOD + "/art", "-type", "f", "-mtime", "+1", "-delete"]).catch(() => null);
    cx.spawn(async cx => {
      for (;;) {
        await this.refresh(cx);
        await cx.sleep(window()?.visible === false ? 8000 : 2000);
      }
    });
    // Only the status-row copy answers global transport keys, so a strip and
    // an open panel can never double-dispatch the same press.
    if (!this.block) return;
    cx.spawn(async cx => {
      for (;;) {
        const command = await nextCommand();
        if (command === "open") this.openPanel();
        else if (transportKeys.includes(command)) this.control(command, cx);
      }
    });
  }

  pick(states) {
    if (!states.length) return null;
    if (this.chosenBus) {
      const chosen = states.find(s => s.bus === this.chosenBus);
      if (chosen) return chosen;
      this.chosenBus = null;
    }
    const rank = s => (s.status === "Playing" ? 0 : 1) * 10 + (s.track ? 0 : 1);
    return [...states].sort((a, b) => rank(a) - rank(b))[0];
  }

  async refresh(cx) {
    try {
      const entries = await listPlayers();
      const states = [];
      for (const { bus, pid } of entries) {
        try {
          const state = await readPlayer(bus);
          if (state.identity === "mpv") state.deck = await deckCheck(pid);
          states.push(state);
        } catch { /* vanished between list and read */ }
      }
      const chosen = this.pick(states);
      // The strip has no use for position or volume; leave them out of its
      // signature so a playing track doesn't redraw the window every poll.
      const sig = JSON.stringify(chosen ? [
        chosen.bus, chosen.status, chosen.track, chosen.deck || 0,
        this.overlay ? [Math.floor(chosen.position), chosen.volume] : 0,
        states.length,
      ] : ["empty", states.length]);
      if (sig === this.signature) return;
      this.signature = sig;
      this.readAt = Date.now();
      this.player = chosen ? { ...chosen, playing: chosen.status === "Playing", players: states } : { players: states };
      if (chosen?.track?.artUrl && chosen.track.artUrl !== this.artUrl) {
        this.artUrl = chosen.track.artUrl;
        this.cover = await this.cacheArt(this.artUrl);
      } else if (!chosen?.track) {
        this.artUrl = null;
        this.cover = null;
      }
      if (!this.block && chosen) this.volume?.set_value(chosen.volume);
      this.resize();
      cx.notify();
    } catch (e) {
      if (this.player.error === message(e)) return;
      this.player = { error: message(e), players: [] };
      this.signature = null;
      this.cover = null;
      this.resize();
      cx.notify();
    }
  }

  // The block collapses to a launcher when nothing is queued anywhere,
  // exactly as the powertools strip did: media starting is what expands it.
  resize() {
    if (!this.block) return;
    const px = this.player.track ? 320 : 32;
    if (px === this.width) return;
    this.width = px;
    run("layout.resize", { id: this.block, px });
  }

  position() {
    const s = this.player;
    if (!s.track) return 0;
    const elapsed = s.playing ? (Date.now() - this.readAt) / 1000 : 0;
    return Math.min(s.track.length || Infinity, s.position + elapsed);
  }

  async cacheArt(url) {
    if (this.covers.has(url)) return this.covers.get(url);
    try {
      const dir = appHome() + "/data/" + MOD + "/art";
      await fs.mkdir(dir, { recursive: true });
      const key = [...url].reduce((a, c) => ((a * 31 + c.charCodeAt(0)) >>> 0), 7).toString(36);
      const ext = (url.match(/\.(png|jpe?g|webp)(\?|#|$)/i)?.[1] ?? "img").toLowerCase().replace("jpeg", "jpg");
      const name = key + "." + ext;
      if (url.startsWith("file://")) {
        // The URL comes from whichever player is on the bus: regular files only, and capped.
        const r = await exec("sh", ["-c", '[ -f "$1" ] && [ "$(wc -c < "$1")" -le 8388608 ] && cp -- "$1" "$2"', "art", decodeURIComponent(url.slice(7)), dir + "/" + name], { timeout: 10000 });
        if (r.code !== 0) return null;
      } else if (/^https?:/.test(url)) {
        const r = await exec("curl", ["-sfL", "-m", "10", "--proto", "=http,https", "--max-filesize", "8388608", "-o", dir + "/" + name, "--", url], { timeout: 15000 });
        if (r.code !== 0) return null;
      } else return null;
      const asset = "data/" + MOD + "/art/" + name;
      this.covers.set(url, asset);
      if (this.covers.size > 8) {
        const oldest = this.covers.keys().next().value;
        const stale = this.covers.get(oldest);
        this.covers.delete(oldest);
        fs.rm(appHome() + "/" + stale).catch(() => {});
      }
      return asset;
    } catch { return null; }
  }

  control(action, cx) {
    const s = this.player;
    if (!s.bus) return;
    this.pressed = action;
    cx.notify();
    cx.spawn(async cx => {
    try {
      if (action === "louder" || action === "quieter") {
        await setVolume(s.bus, (s.volume + (action === "louder" ? 5 : -5)) / 100);
      } else {
        await busControl(s.bus, methods[action] ?? "PlayPause");
      }
    } catch { /* player vanished or refused — the next poll shows the truth */ }
    this.pressed = null;
    this.signature = null;
    await this.refresh(cx);
    });
  }

  applyVolume(cx, percent) {
    if (!this.player.bus) return;
    cx.spawn(async cx => {
      try { await setVolume(this.player.bus, percent / 100); } catch { /* as above */ }
      this.signature = null;
      await this.refresh(cx);
    });
  }

  cyclePlayer(cx) {
    const list = this.player.players ?? [];
    if (list.length < 2) return;
    const index = list.findIndex(p => p.bus === this.player.bus);
    this.chosenBus = list[(index + 1) % list.length].bus;
    this.signature = null;
    cx.spawn(async cx => await this.refresh(cx));
  }

  // The deck's own mpv is the shown player: open the deck itself — it is the
  // richer control surface for its own music. Anyone else: the generic overlay.
  openPanel() { run("mod.open", { name: this.player.deck ? "mainframe-player" : MOD }); }
  closePanel() { if (this.overlay) closeOverlay(this.overlay); }

  key(e, cx) {
    const key = e.keystroke;
    if (key === "escape") this.closePanel();
    else if (key === "up" || key === "down") this.control(key === "up" ? "louder" : "quieter", cx);
    else {
      const command = { space: "toggle", left: "previous", right: "next" }[key];
      if (!command) return;
      this.control(command, cx);
    }
    cx.stop_propagation();
  }

  render(cx) {
    const t = theme();
    if (this.block) return statusBar(this, t, cx);
    return panel(this, t);
  }
}
