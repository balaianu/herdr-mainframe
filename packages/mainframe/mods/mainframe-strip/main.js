// Thin HUD strips for the Mainframe layout. The ticker under the tab bar: where you are, what
// just happened, and a hairline that breathes with the machine's load.

import { View, div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { agents, appHome, checking, exec, focused, machines, panes, run, setShared, settings, shared, spaces, theme, window } from "herdr";
// names: made-up names while shared `names.hidden` is on.
import * as alias from "./alias.js";
import { SH, parseSh } from "./parse.js";
import { detect, read } from "./collect.js";
import { MF_VERSION } from "./version.js";
import { decode, roll } from "./motion.js";
import { endings } from "./endings.js";
import { logged, stretches } from "./tape.js";

const HUD = "IBM Plex Mono";
const DAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
const TRACE_MS = 3200;
// Agents pause between turns, so quiet has to last before it is announced.
const QUIET_MS = 5000;
const DUMP_KEY = "mainframe-egg.dump";
const DUMP_MS = 7000;
// At most this often by itself; after this long away; after agents worked this long.
const ANNOUNCE_GAP_MS = 20 * 60_000;
const AWAY_MS = 10 * 60_000;
const SHIFT_MS = 10 * 60_000;
const TAPE_KEY = "mainframe-egg.tape";
const TAPE_MS = 9000;
const TAPE_CELLS = 72;
// How hard the agents burn against the session's best, in steps: the pane plates warm with it.
const HEAT_KEY = "mainframe-ticker.heat";
const HEAT_STEPS = 4;
export const heatOf = (rate, peak) => (rate > 0 ? Math.min(HEAT_STEPS, Math.ceil(rate / Math.max(peak, PEAK_FLOOR) * HEAT_STEPS)) : 0);
// A record is a rate this far past the session's best, and worth the word.
const PEAK_MARGIN = 1.1;
const PEAK_FLOOR = 1e6;
export const BURN = "mainframe-ticker.burn";
const BURN_MS = 60_000;
const burnOn = () => shared(BURN) !== false;
// The rate is the last five minutes' average.
export const burnRate = (buckets) => buckets.slice(-5).reduce((a, n) => a + n, 0) / 5;
export const tokens = (n) => (n >= 999_500 ? `${(n / 1e6).toFixed(1)}M` : n >= 1000 ? `${Math.round(n / 1000)}k` : String(Math.round(n)));

const label = (t, text) => div().flex_none().text_color(t.dim).font_medium().text_size(10).child(text);
const sep = (t) => div().flex_none().text_color(t.border).child("·");
const hidden = () => shared("names.hidden") === true;
// A remote terminal's address starts with its machine's name.
const addressOf = (address) => {
  const at = hidden() ? String(address ?? "").indexOf("/") : -1;
  return at < 0 ? address : alias.machine(address.slice(0, at)) + address.slice(at);
};
const nameOf = (a) => {
  const name = a.tab_name || a.title;
  return (hidden() ? alias.label(name, a.program?.name) : name) || a.program?.name || addressOf(a.address);
};

// Blend two #rrggbb colors; k = 0 gives a, 1 gives b.
function mix(a, b, k) {
  const p = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return "#" + [0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * k).toString(16).padStart(2, "0")).join("");
}

// The sidebar's script samples CPU and power for a second; a click shouldn't wait that long.
export const quick = (script) => script.replace("sleep 1\n", () => "sleep 0.2\n").replace("($2-$1)/1e6", () => "($2-$1)/2e5");

// A dry word for the hour, or nothing.
export function salute(hour) {
  if (hour >= 22 || hour < 6) return "CONSIDER SLEEP";
  if (hour >= 12 && hour < 14) return "CONSIDER LUNCH";
  if (hour >= 19 && hour < 21) return "CONSIDER DINNER";
  return null;
}

// A figure the computer can't report is left out.
export function localLine(s, word) {
  const tail = word ? ` // ${word}` : "";
  if (!s) return `LOCAL // v${MF_VERSION} · NO READING` + tail;
  const gb = (n) => (n / 2 ** 30).toFixed(1);
  const has = (v, text) => (v == null ? null : text(v));
  const up = s.more.uptime;
  return "LOCAL // " + [
    `v${MF_VERSION}`,
    has(s.cpu, (v) => `CPU ${Math.round(v)}%`),
    has(s.gpu, (v) => `GPU ${Math.round(v)}%`),
    s.more.ramUsed != null && s.more.ramTotal != null ? `RAM ${gb(s.more.ramUsed)}/${gb(s.more.ramTotal)}G` : has(s.ram, (v) => `RAM ${Math.round(v)}%`),
    has(s.disk, (v) => `DISK ${Math.round(v)}%`),
    has(s.temp, (v) => `${Math.round(v)}°C`),
    has(s.watts, (v) => `${Math.round(v)}W`),
    has(up, (v) => (v >= 86400 ? `UP ${Math.floor(v / 86400)}d${Math.floor((v % 86400) / 3600)}h` : `UP ${Math.floor(v / 3600)}h${String(Math.floor((v % 3600) / 60)).padStart(2, "0")}m`)),
  ].filter(Boolean).join(" · ") + tail;
}

export default class Strip extends View {
  init(_props, cx) {
    // Boot: the ticker types its status line once per start, then settles.
    this.boot = 0;
    this.bootTask = cx.timer.every(28, (cx) => {
      this.boot += 2;
      if (this.boot > 150) { this.boot = null; this.bootTask?.cancel(); }
      cx.notify();
    });
    this.prev = null;
    this.trace = null;
    this.burn = null;
    this.wasBurning = false;
    this.peak = null;
    // A click from before this strip loaded is not asked again.
    this.dumpSeen = shared(DUMP_KEY);
    this.tapeSeen = shared(TAPE_KEY);
    this.log = [];
    try { this.log = JSON.parse(localStorage.getItem("tape") ?? "[]"); } catch {} // An unreadable tape starts over.
    if (!checking()) cx.timer.every(BURN_MS, (cx) => { this.presence(cx); this.readBurn(cx); });
  }

  // Nothing is read while the graph is off or the window is hidden.
  readBurn(cx) {
    if (!burnOn() || window()?.visible === false || this.reading) return false;
    this.reading = true;
    cx.spawn(async (cx) => {
      try {
        const r = await exec("node", [`${appHome()}/mods/mainframe-strip/burn.mjs`], { timeout: 15_000 });
        const doc = r.code === 0 ? JSON.parse(r.stdout) : null;
        this.burn = Array.isArray(doc?.buckets) ? doc.buckets : null;
        this.overdrive(cx);
        this.warm();
      } catch { this.burn = null; }
      this.reading = false;
      cx.notify();
    });
    return true;
  }

  burnGraph(t, cx) {
    const on = burnOn();
    // Read at once when first drawn or switched on, then by the timer.
    // A read refused before the window shows is asked for again on the next draw.
    if (!on) {
      if (this.wasBurning) cx.timer.after(0, () => setShared(HEAT_KEY, 0));
      this.wasBurning = false;
    }
    else if (!this.wasBurning && !checking()) this.wasBurning = this.readBurn(cx);
    if (!on || !this.burn) return null;
    const most = Math.max(...this.burn);
    return h_flex().id("mf-burn").flex_none().gap(6).items_center().cursor_pointer()
      .tooltip("Claude Code and Devin tokens a minute on this computer, last 30 minutes. The figure is the last 5 minutes' average.")
      .on_click(() => run("mod.open", { name: "mainframe-agent-usage" }))
      .child(label(t, "BURN"))
      .child(h_flex().h(12).items_end().gap(1).children(this.burn.map((n) => div().w(2)
        .h(n > 0 ? Math.max(2, Math.round(n / most * 12)) : 1).bg(n > 0 ? (this.record ? "#ffffff" : t.accent) : t.border))))
      .child(h_flex().flex_none().text_color(t.foreground).child(roll("mf-rate", tokens(burnRate(this.burn)), 11)).child("/min"))
      .when(Boolean(this.record) && (this.width ?? Infinity) >= 900, (el) => el.child(div().flex_none().text_color(t.accent).font_semibold()
        .loop("opacity", { from: 0.4, to: 1, period: 500 }).child("NEW PEAK")))
      .child(sep(t));
  }

  // Status changes become one short line in the ticker, newest wins.
  watch(list, cx) {
    const now = new Map(list.map((a) => [a.address, a.status]));
    const busy = (status) => status === "working" || status === "blocked";
    if (!this.shiftAt && [...now.values()].some(busy)) this.shiftAt = Date.now();
    if (this.quiet && [...now.values()].some(busy)) { this.quiet.cancel(); this.quiet = null; }
    if (this.prev && !checking()) {
      if (!this.quiet && [...this.prev.values()].includes("working") && ![...now.values()].some(busy)) {
        this.quiet = cx.timer.after(QUIET_MS, (cx) => { this.quiet = null; this.allClear(cx); });
      }
      for (const a of list) {
        const was = this.prev.get(a.address);
        if (was === undefined || was === a.status) continue;
        const word = { done: "DONE", blocked: "INPUT REQ" }[a.status];
        if (!word) continue;
        const at = Date.now();
        this.trace = { agent: a, word, status: a.status, at };
        cx.timer.after(TRACE_MS, (cx) => { if (this.trace?.at === at) { this.trace = null; cx.notify(); } });
      }
    }
    this.prev = now;
    if (checking()) return;
    const log = logged(this.log ?? [], list, Date.now());
    if (log !== this.log) { this.log = log; localStorage.setItem("tape", JSON.stringify(log)); }
  }

  // One green pass along the hairline, and a word in the ticker.
  allClear(cx) {
    const at = Date.now(), long = this.shiftAt && at - this.shiftAt >= SHIFT_MS;
    this.shiftAt = null;
    if (long) cx.timer.after(TRACE_MS + 200, (cx) => this.announce("quiet", cx));
    this.trace = { word: "ALL QUIET", status: "done", at };
    cx.timer.after(TRACE_MS, (cx) => { if (this.trace?.at === at) { this.trace = null; cx.notify(); } });
    this.sweep = 0;
    const task = cx.timer.every(16, (cx) => {
      this.sweep = Math.min(1, (this.sweep ?? 0) + 0.025);
      if (this.sweep >= 1) { task.cancel(); cx.timer.after(900, (cx) => { this.sweep = null; cx.notify(); }); }
      cx.notify();
    });
    cx.notify();
  }

  warm() {
    const heat = this.burn ? heatOf(burnRate(this.burn), this.peak ?? 0) : 0;
    // Every mod redraws on a shared change: only a new step is worth one.
    if ((shared(HEAT_KEY) ?? 0) !== heat) setShared(HEAT_KEY, heat);
  }

  // The first reading sets the bar from its own half hour; only a later, higher rate beats it.
  overdrive(cx) {
    if (!this.burn) return;
    const rate = burnRate(this.burn);
    if (this.peak === null) {
      this.peak = Math.max(rate, ...this.burn.map((_, i) => (i < 4 ? 0 : burnRate(this.burn.slice(0, i + 1)))));
      return;
    }
    if (rate >= PEAK_FLOOR && rate > this.peak * PEAK_MARGIN) {
      this.record = true;
      cx.timer.after(4200, (cx) => this.announce("peak", cx));
      cx.timer.after(4000, (cx) => { this.record = false; cx.notify(); });
    }
    this.peak = Math.max(this.peak, rate);
  }

  // The readout comes up by itself on a moment worth marking, seldom, and never over a question.
  announce(why, cx) {
    const now = Date.now(), w = window();
    if (checking() || !w?.active || w.visible === false || this.boot !== null || this.dump != null || this.playing) return false;
    if (now - (this.announcedAt ?? 0) < ANNOUNCE_GAP_MS || agents().some((a) => a.status === "blocked")) return false;
    this.announcedAt = now;
    this.startDump(cx, why);
    return true;
  }

  // Back after a while away, or a new part of the day.
  presence(cx) {
    if (checking()) return;
    const now = Date.now(), here = window()?.active !== false;
    const away = here && this.awayAt ? now - this.awayAt : 0;
    this.awayAt = here ? null : this.awayAt ?? now;
    const word = salute(new Date(now).getHours()), before = this.hourWord;
    this.hourWord = word;
    if (away >= AWAY_MS) this.announce("back", cx);
    else if (word && before !== undefined && word !== before) this.announce("hour", cx);
  }

  // Reads this computer once, then types what it said.
  startDump(cx, why = null) {
    this.dumpTask?.cancel();
    this.dumpEnd?.cancel();
    const asked = (this.asked = (this.asked ?? 0) + 1);
    cx.spawn(async (cx) => {
      let stats = null;
      try {
        // Windows outside WSL has no sh to ask: the sidebar's own reader goes to typeperf there.
        if (window()?.platform === "windows" && !settings()?.wsl) {
          this.windows ??= await detect(null);
          stats = await read(null, this.windows);
        } else {
          const r = await exec("sh", ["-c", quick(SH), "sh"], { timeout: 15_000 });
          if (r.stdout.includes("os=")) stats = parseSh(r.stdout);
        }
      } catch {} // The line says there is no reading.
      if (asked !== this.asked) return;
      const now = new Date(), list = agents(), count = (status) => list.filter((a) => a.status === status).length;
      const words = endings(stats, { why, word: salute(now.getHours()), at: now, working: count("working"), done: count("done") });
      const fresh = words.length > 1 ? words.filter((word) => word !== this.lastWord) : words;
      this.lastWord = fresh[Math.floor(Math.random() * fresh.length)] ?? null;
      this.line = localLine(stats, this.lastWord);
      this.dump = 0;
      this.dumpTask = cx.timer.every(28, (cx) => {
        this.dump += 3;
        if (this.dump >= this.line.length) this.dumpTask.cancel();
        cx.notify();
      });
      this.dumpEnd = cx.timer.after(DUMP_MS, (cx) => { this.dump = null; cx.notify(); });
      cx.notify();
    });
  }

  hairline(t, list) {
    const working = list.filter((a) => a.status === "working").length;
    // Load as light: the line warms from border toward orange with the share of agents at work.
    const k = list.length ? Math.min(1, working / Math.max(3, list.length * 0.5)) : 0;
    return div().absolute().left_0().right_0().bottom_0().h(1).bg(t.border)
      .when(working > 0, (el) => el.child(div().absolute().inset_0().bg(mix(t.border, t.accent, 0.35 + 0.65 * k))
        .loop("opacity", { from: 0.25, to: 1, period: 4000 })))
      .when(this.sweep != null, (el) => el.child(div().absolute().left_0().bottom_0().h(1).w(Math.round((this.width ?? 800) * this.sweep)).bg(t.done)));
  }

  bootLine(t, list) {
    // machines() includes this computer; "ready" is a reachable node.
    const nodes = machines();
    const live = nodes.filter((m) => m.layout === "ready").length;
    const all = Math.max(1, nodes.length);
    const text = `MF·2049 // BOOT · NODES ${live}/${all} LINKED · AGENTS ${String(list.length).padStart(2, "0")} ONLINE · SYSTEM READY`;
    return this.typed(t, text, this.boot);
  }

  typed(t, text, chars) {
    return h_flex().flex_1().min_w(0).overflow_hidden().items_center().text_color(t.ansi2)
      .child(div().flex_none().child(text.slice(0, chars)))
      .child(div().flex_none().w(7).h(11).ml(2).bg(t.accent));
  }

  tape(t) {
    const cells = stretches(this.log, Date.now(), TAPE_CELLS), most = Math.max(1, ...cells.map((c) => c.work));
    const time = (at) => new Date(at).toTimeString().slice(0, 5);
    const waits = this.log.filter((e, i) => e.wait > (this.log[i - 1]?.wait ?? 0)).length;
    return h_flex().id("mf-tape").flex_1().min_w(0).gap(8).items_center().overflow_hidden()
      .child(label(t, "TAPE"))
      .child(div().flex_none().text_color(t.dim).child(time(this.log[0]?.at ?? Date.now())))
      .child(h_flex().flex_none().relative().h(14).items_end().gap(1).children(cells.map((c) => div().w(4)
        .h(c.work ? 3 + Math.round(c.work / most * 11) : c.wait ? 14 : 1).bg(c.wait ? t.blocked : c.work ? t.accent : t.border)))
        // The playhead crosses once while the tape shows, and then waits at its end.
        .child(div().id("mf-playhead").absolute().top_0().bottom_0().w(2).bg("#ffffff")
          .left(this.playhead ? TAPE_CELLS * 5 : 0).transition("left", { duration: 2400, easing: "ease-in-out" })))
      .child(div().flex_none().text_color(t.foreground).child("NOW"))
      .child(sep(t))
      .child(div().flex_none().text_color(t.muted).child(`PEAK ${Math.max(0, ...cells.map((c) => c.work))} AT WORK`))
      .child(sep(t))
      .child(div().flex_none().text_color(waits ? t.blocked : t.muted).child(`${waits} ${waits === 1 ? "WAIT" : "WAITS"}`));
  }

  ticker(t, cx) {
    const all = spaces();
    const list = agents();
    this.watch(list, cx);
    const f = focused();
    const space = all.find((s) => s.id === f?.space) ?? all.find((s) => s.active);
    const tabs = space?.tabs ?? [];
    const tabAt = tabs.findIndex((c) => c.id === f?.tab);
    const tabPanes = panes().filter((p) => p.tab === f?.tab);
    const zoomed = tabPanes.some((p) => p.zoomed);
    const d = new Date();
    const date = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")} ${DAYS[d.getDay()]}`;
    const burn = this.burnGraph(t, cx);
    const root = h_flex().id("mf-ticker").relative().size_full().pl(2).pr(12).gap(8).items_center()
      .bg(t.chrome).font_family(HUD).text_size(11)
      .on_size_change((size) => { this.width = Math.round(size.width); })
      .child(div().flex_none().w(3).h(10).bg(t.accent))
      .child(this.hairline(t, list));
    if (this.boot !== null) return root.child(this.bootLine(t, list));
    const ask = shared(DUMP_KEY);
    if (ask !== this.dumpSeen) { this.dumpSeen = ask; if (!checking()) this.startDump(cx); }
    if (this.dump != null) return root.child(this.typed(t, this.line, this.dump));
    this.presence(cx);
    const held = shared(TAPE_KEY);
    if (held !== this.tapeSeen) {
      this.tapeSeen = held;
      if (!checking()) {
        this.playing = held;
        this.playhead = false;
        cx.timer.after(60, (cx) => { this.playhead = true; cx.notify(); });
        cx.timer.after(TAPE_MS, (cx) => { if (this.playing === held) { this.playing = null; cx.notify(); } });
      }
    }
    if (this.playing) return root.child(this.tape(t));
    const tr = this.trace;
    const spaceName = hidden() ? alias.project(space?.name) : space?.name;
    const branch = hidden() ? alias.branch(space?.branch) : space?.branch;
    return root
      .child(label(t, "SECTOR"))
      .child(div().flex_none().text_color(t.ansi2).font_semibold().child(decode(this, "sector", (spaceName || "—").toUpperCase(), cx)))
      .child(sep(t))
      .child(label(t, "TAB"))
      .child(div().flex_none().text_color(t.foreground).child(tabs.length ? `${String(tabAt + 1).padStart(2, "0")}/${String(tabs.length).padStart(2, "0")}` : "—"))
      .child(sep(t))
      .child(label(t, "SPACES"))
      .child(div().flex_none().text_color(t.foreground).child(String(all.length)))
      .child(h_flex().flex_1().min_w(0).justify_center()
        .when(Boolean(tr), (el) => el.child(div().truncate().font_semibold()
          .text_color(tr.status === "blocked" ? t.blocked : tr.status === "done" ? t.done : t.working)
          .loop("opacity", { from: 0.55, to: 1, period: 700 }).child(tr.agent ? `› ${String(nameOf(tr.agent)).toUpperCase()} ${tr.word}` : `› ${tr.word}`))))
      // In a narrow window a passing word needs the graph's room.
      .when(Boolean(burn) && !(tr && (this.width ?? Infinity) < 900), (el) => el.child(burn))
      // The status bar already counts agents; the ticker reports the space's branch and the tab's panes.
      .when(Boolean(branch), (el) => el.child(label(t, "BR"))
        .child(div().flex_none().max_w(220).truncate().text_color(t.ansi11).child(decode(this, "branch", `⎇ ${branch}`, cx)))
        .child(sep(t)))
      .child(label(t, "PANES"))
      .child(div().flex_none().text_color(zoomed ? t.accent : t.foreground).font_semibold()
        .child(`${String(tabPanes.length).padStart(2, "0")}${zoomed ? " · ZOOM" : ""}`))
      .child(sep(t))
      .child(div().flex_none().text_color(t.dim).child(date));
  }

  render(cx) {
    return this.ticker(theme(), cx);
  }
}
