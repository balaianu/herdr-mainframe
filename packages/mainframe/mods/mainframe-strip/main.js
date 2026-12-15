// Thin HUD strips for the Mainframe layout. The ticker under the tab bar: where you are, what
// just happened, and a hairline that breathes with the machine's load.

import { View, div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { agents, checking, focused, machines, panes, shared, spaces, theme } from "herdr";
// names: made-up names while shared `names.hidden` is on.
import * as alias from "./alias.js";

const HUD = "IBM Plex Mono";
const DAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
const TRACE_MS = 3200;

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
  }

  // Status changes become one short line in the ticker, newest wins.
  watch(list, cx) {
    const now = new Map(list.map((a) => [a.address, a.status]));
    if (this.prev && !checking()) {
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
  }

  hairline(t, list) {
    const working = list.filter((a) => a.status === "working").length;
    // Load as light: the line warms from border toward orange with the share of agents at work.
    const k = list.length ? Math.min(1, working / Math.max(3, list.length * 0.5)) : 0;
    return div().absolute().left_0().right_0().bottom_0().h(1).bg(t.border)
      .when(working > 0, (el) => el.child(div().absolute().inset_0().bg(mix(t.border, t.accent, 0.35 + 0.65 * k))
        .loop("opacity", { from: 0.25, to: 1, period: 4000 })));
  }

  bootLine(t, list) {
    // machines() includes this computer; "ready" is a reachable node.
    const nodes = machines();
    const live = nodes.filter((m) => m.layout === "ready").length;
    const all = Math.max(1, nodes.length);
    const text = `MF·2049 // BOOT · NODES ${live}/${all} LINKED · AGENTS ${String(list.length).padStart(2, "0")} ONLINE · SYSTEM READY`;
    return h_flex().flex_1().items_center().text_color(t.ansi2)
      .child(div().flex_none().child(text.slice(0, this.boot)))
      .child(div().flex_none().w(7).h(11).ml(2).bg(t.accent));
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
    const root = h_flex().id("mf-ticker").relative().size_full().pl(2).pr(12).gap(8).items_center()
      .bg(t.chrome).font_family(HUD).text_size(11)
      .child(div().flex_none().w(3).h(10).bg(t.accent))
      .child(this.hairline(t, list));
    if (this.boot !== null) return root.child(this.bootLine(t, list));
    const tr = this.trace;
    const spaceName = hidden() ? alias.project(space?.name) : space?.name;
    const branch = hidden() ? alias.branch(space?.branch) : space?.branch;
    return root
      .child(label(t, "SECTOR"))
      .child(div().flex_none().text_color(t.ansi2).font_semibold().child((spaceName || "—").toUpperCase()))
      .child(sep(t))
      .child(label(t, "TAB"))
      .child(div().flex_none().text_color(t.foreground).child(tabs.length ? `${String(tabAt + 1).padStart(2, "0")}/${String(tabs.length).padStart(2, "0")}` : "—"))
      .child(sep(t))
      .child(label(t, "SPACES"))
      .child(div().flex_none().text_color(t.foreground).child(String(all.length)))
      .child(h_flex().flex_1().min_w(0).justify_center()
        .when(Boolean(tr), (el) => el.child(div().truncate().font_semibold()
          .text_color(tr.status === "blocked" ? t.blocked : tr.status === "done" ? t.done : t.working)
          .loop("opacity", { from: 0.55, to: 1, period: 700 }).child(`› ${String(nameOf(tr.agent)).toUpperCase()} ${tr.word}`))))
      // The status bar already counts agents; the ticker reports the space's branch and the tab's panes.
      .when(Boolean(branch), (el) => el.child(label(t, "BR"))
        .child(div().flex_none().max_w(220).truncate().text_color(t.ansi11).child(`⎇ ${branch}`))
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
