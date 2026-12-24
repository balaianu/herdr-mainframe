// Status-bar HUD for the Mainframe layout: a pulsing alert when an agent needs input, a clickable
// tally of agents by status (each click cycles through that group), and a clock.

import { View, div, svg } from "gpui-kit";
import { h_flex } from "gpui-base";
import { agents, run, shared, setShared, theme, checking, window } from "herdr";
// names: made-up names while shared `names.hidden` is on.
import * as alias from "./alias.js";
import { roll } from "./motion.js";

const HUD = "IBM Plex Mono";
const GROUPS = [
  ["blocked", "▲", "INPUT", "blocked"],
  ["working", "●", "PROC", "working"],
  ["done", "■", "DONE", "done"],
  ["idle", "○", "IDLE", "dim"],
];

const HOLD_MS = 600;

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
const clock = () => new Date().toTimeString().slice(0, 5);

export default class Status extends View {
  init(_props, cx) {
    this.cursor = {};
    this.time = clock();
    if (checking()) return;
    cx.timer.every(15000, (cx) => {
      if (window()?.visible === false) return;
      const now = clock();
      if (now !== this.time) { this.time = now; cx.notify(); }
    });
    // Seconds tick only while the clock is hovered.
    cx.timer.every(1000, (cx) => { if (this.clockHover) { this.time = clock(); cx.notify(); } });
  }

  // Focus the next agent in a status group, wrapping around.
  cycle(status, list) {
    if (!list.length) return;
    const i = ((this.cursor[status] ?? -1) + 1) % list.length;
    this.cursor[status] = i;
    run("agent.focus", { terminal: list[i].address });
  }

  // The block hugs its content so the buttons beside it stay right-aligned; it widens only while the alert shows.
  fit(text, night, cx) {
    const px = Math.min(780, 470 + (night ? 28 : 0) + (text ? Math.ceil(text.length * 7) + 64 : 0));
    if (px === this.px || checking()) return;
    this.px = px;
    cx.spawn(async (cx) => { await cx.sleep(0); run("layout.resize", { id: "mf-status", px }); });
  }

  render(cx) {
    const t = theme();
    const all = agents();
    const by = (s) => all.filter((a) => (s === "idle" ? !["blocked", "working", "done"].includes(a.status) : a.status === s));
    const blocked = by("blocked");
    const alert = blocked.length > 0;
    const alertText = alert ? `INPUT REQ · ${nameOf(blocked[0]).toUpperCase()}${blocked.length > 1 ? ` +${blocked.length - 1}` : ""}` : null;
    const night = new Date().getHours() < 6;
    this.fit(alertText, night, cx);

    return h_flex().id("mf-status").size_full().items_center().justify_end().gap(2).pr(8)
      .font_family(HUD).text_size(11.5)
      .when(alert, (el) => el.child(
        h_flex().id("mf-alert").h(20).px(10).gap(8).items_center().mr(8)
          .bg(t.blocked + "26").border_1().border_color(t.blocked).text_color(t.blocked)
          .font_semibold().cursor_pointer()
          .hover((s) => s.bg(t.blocked + "40"))
          .tooltip("Go to the agent waiting for you")
          .on_click((_e, cx) => this.cycle("blocked", blocked))
          .child(svg("mods/mainframe-status/hazard.svg").w(8).h(18).text_color(t.blocked))
          .child(div().size(7).bg(t.blocked).loop("opacity", { from: 0.2, to: 1, period: 900 }))
          .child(alertText)))
      .children(GROUPS.map(([status, glyph, label, color]) => {
        const list = by(status);
        const c = list.length ? t[color] : t.dim;
        return h_flex().id(`mf-tally-${status}`).h(20).px(8).gap(5).items_center()
          .text_color(c).cursor_pointer()
          .hover((s) => s.bg(t.hover))
          .tooltip(list.length ? `Cycle through ${label.toLowerCase()} agents` : `No ${label.toLowerCase()} agents`)
          .on_click((_e, cx) => this.cycle(status, list))
          .child(status === "working" && list.length
            ? div().child(glyph).loop("opacity", { from: 0.35, to: 1, period: 1100 })
            : div().child(glyph))
          .child(roll(`mf-n-${status}`, String(list.length), 11.5)).child(label);
      }))
      .child(div().w(1).h(14).mx(6).bg(t.border))
      .child(h_flex().gap(6).items_center()
        // Unmarked on purpose: the strip answers a click with a readout.
        .child(div().id("mf-barcode").on_click(() => setShared("mainframe-egg.dump", Date.now()))
          .child(svg("mods/mainframe-status/barcode.svg").w(30).h(10).text_color(t.ansi2)))
        // The registration mark, the same ▌ stamp as the wordmark and the ticker.
        .child(h_flex().gap(4).items_center().child(div().w(3).h(10).bg(t.accent))
          .child(div().text_color(night ? t.accent : t.ansi2).text_size(10).font_semibold().child(night ? "NIGHT SHIFT" : "MF·2049")))
        .child(h_flex().id("mf-clock").font_semibold().text_color(t.foreground)
          .on_hover((h, cx) => { this.clockHover = h; this.time = clock(); if (!h) this.hold?.cancel(); cx.notify(); })
          // Unmarked, like the barcode: held, the clock plays the session back in the strip.
          .on_mouse_down("left", (_e, cx) => { this.hold?.cancel(); this.hold = cx.timer.after(HOLD_MS, () => setShared("mainframe-egg.tape", Date.now())); })
          .on_mouse_up("left", () => this.hold?.cancel())
          .child(roll("mf-hh", this.time.slice(0, 2), 11.5))
          .child(div().loop("opacity", { from: 0.25, to: 1, period: 2000 }).child(":"))
          .child(roll("mf-mm", this.time.slice(3, 5), 11.5))
          .when(Boolean(this.clockHover), (el) => el.child(div().text_color(t.dim).child(`:${String(new Date().getSeconds()).padStart(2, "0")}`))))
        .child(div().w(7).h(12).bg(t.accent).loop("opacity", { from: 0, to: 1, period: 1060 })));
  }
}
