// HUD pane header for the Mainframe layout: an index plate, the program in caps, a `//` path
// readout and a bracketed status lamp; a hairline under the header lights up in the accent on focus.
// Derived from the `pane-names` mod (itself from Herdr's `sheet-pane`, Apache-2.0); keeps its
// hidden-names support and Back/Forward target.

import { View, div, svg, image } from "gpui-kit";
import { h_flex } from "gpui-base";
import { agents, terminals, layoutOptions, panes, props, run, theme, home, layout, shared, spaces, exec, window, checking } from "herdr";
// names: a made-up folder, branch and name while shared `names.hidden` is on.
import * as alias from "./alias.js";
import { agentGlyph, changed, glyphsOn } from "./agent-glyph.js";
import { decode } from "./motion.js";

export const POWER_ON = "mainframe-pane.power_on";
// Every header draws from this module: the panes there at its first draw are old ones.
let known = null;
// Per tab, the pane with the focus and the one that had it before: the two ends of a handoff.
const trail = new Map();

// Whether the focus goes forward (right or down) from `was` to `now`: Herdr lists a tab's panes in
// reading order and says nothing of where they are. Null when there is no such move.
export function heading(siblings, was, now) {
  const from = siblings.findIndex((p) => p.pane === was), to = siblings.findIndex((p) => p.pane === now);
  return from < 0 || to < 0 || from === to ? null : to > from;
}

function mix(a, b, k) {
  const part = (hex, i) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  return "#" + [0, 1, 2].map((i) => Math.round(part(a, i) + (part(b, i) - part(a, i)) * k).toString(16).padStart(2, "0")).join("");
}

const hidden = () => shared("names.hidden") === true;
// A remote terminal's address starts with its machine's name.
const addressOf = (address) => {
  const at = hidden() ? String(address ?? "").indexOf("/") : -1;
  return at < 0 ? address : alias.machine(address.slice(0, at)) + address.slice(at);
};

// names: where the layout puts the header, for the side-button target below. Match the first
// visible tab frame, including the active child of a stack.
function paneFrame(node) {
  if (!node || node.hidden) return null;
  if (node.content?.tab && node.content.pane) return node.content.pane;
  let children = node.children ?? [];
  if (node.type === "stack") {
    const visible = children.filter(child => !child.hidden);
    children = [visible.find(child => child.id === node.active) ?? visible[0]];
  }
  for (const child of children) {
    const frame = paneFrame(child);
    if (frame) return frame;
  }
  return null;
}

function icon(p, size, color) {
  if (!p?.icon) return null;
  return p.tint ? svg(p.icon).size(size).flex_none().text_color(color) : image(p.icon).w(size).h(size).flex_none();
}

function folder(cwd) {
  if (!cwd) return "";
  const h = home();
  return cwd === h ? "~" : cwd.startsWith(h + "/") ? "~" + cwd.slice(h.length) : cwd;
}

function programInk(theme, background) {
  const rgb = [1, 3, 5].map(i => parseInt(background.slice(i, i + 2), 16));
  const linear = channel => {
    const srgb = channel / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  };
  const light = 0.2126 * linear(rgb[0]) + 0.7152 * linear(rgb[1]) + 0.0722 * linear(rgb[2]);
  const black = (light + 0.05) / 0.05;
  const white = 1.05 / (light + 0.05);
  const ink = black >= white ? 0 : 255;
  const mix = weight => "#" + rgb.map(channel =>
    Math.round(channel + (ink - channel) * weight).toString(16).padStart(2, "0")
  ).join("");
  const foreground = mix(1);
  return {
    ...theme, foreground, muted: foreground, dim: mix(0.78), hover: mix(0.12),
    accent: foreground, working: foreground, blocked: foreground, done: foreground,
  };
}

// names: the Power Tools layout opts its terminal frames into workspace history.
function terminalHistoryTarget(bottom) {
  function press(e, cx) {
    const m = e.modifiers;
    if (m.alt || m.control || m.shift || m.platform || m.function) return;
    cx.stop_propagation();
    run(`mainframe-back-and-forward.${e.button}`);
  }

  // The header spans its pane's width. Herdr clips this transparent hitbox to
  // the frame, even after a split or resize. It only listens for side presses.
  const target = div().absolute().left_0().right_0().h(65536);
  return (bottom ? target.bottom_0() : target.top_0())
    .on_mouse_down("back", press)
    .on_mouse_down("forward", press);
}

const HUD = "IBM Plex Mono";

const STATUS = {
  working: ["PROC", "working", true],
  blocked: ["INPUT REQ", "blocked", true],
  done: ["DONE", "done", false],
};

// Milled edge: a faint light line on top and a dark one below, so chips read as raised metal.
const engrave = (el) => el.relative()
  .child(div().absolute().top_0().left_0().right_0().h(1).bg("#ffffff14"))
  .child(div().absolute().bottom_0().left_0().right_0().h(1).bg("#00000055"));

export default class Pane extends View {
  init(_props, cx) {
    this.hovered = false; this.plateHover = false; this.copied = false; this.git = null; this.gitKey = null; this.last = null; this.flash = false;
    if (checking()) return;
    cx.timer.every(5000, (cx) => { if (window()?.visible !== false) this.poll(cx, true); });
    // Keep the elapsed readout moving while the agent works or waits.
    cx.timer.every(20000, (cx) => {
      const st = panes().find(p => p.pane === props()?.pane)?.status;
      if (window()?.visible !== false && (st === "working" || st === "blocked")) cx.notify();
    });
  }

  // Ahead/behind and uncommitted count for the pane's folder; re-read when the folder changes.
  poll(cx, force) {
    const p = panes().find(p => p.pane === props()?.pane);
    if (!p?.cwd || !p.branch) { if (this.git) { this.git = null; cx.notify(); } return; }
    const key = `${p.cwd}|${p.branch}`;
    if (!force && key === this.gitKey) return;
    this.gitKey = key;
    const machine = spaces().find(s => s.tabs?.some(c => c.id === p.tab))?.machine ?? null;
    cx.spawn(async (cx) => {
      const r = await exec("git", ["status", "--porcelain=v2", "--branch"], { cwd: p.cwd, on: machine, timeout: 4000 });
      if (r.code !== 0) return;
      const ab = /^# branch\.ab \+(\d+) -(\d+)/m.exec(r.stdout);
      const dirty = r.stdout.split("\n").filter(l => l && !l.startsWith("#")).length;
      const next = { ahead: ab ? +ab[1] : 0, behind: ab ? +ab[2] : 0, dirty, upstream: Boolean(ab) };
      if (JSON.stringify(next) !== JSON.stringify(this.git)) { this.git = next; cx.notify(); }
    });
  }

  field(t, label, on) {
    return div().flex_none().font_family(HUD).font_medium().text_size(10).text_color(t.dim).child(label);
  }

  // Marching chevrons while the agent works; a still trace otherwise.
  chevrons(t, st, on) {
    const el = div().flex_none().w(22).whitespace_nowrap().font_family(HUD).font_semibold().text_size(12);
    if (st === "working") return el.text_color(t.working).frames(["›  ", "›› ", "›››", " ››", "  ›", "   "], 160);
    if (st === "blocked") return el.text_color(t.blocked).child("!!!").loop("opacity", { from: 0.3, to: 1, period: 700 });
    return el.text_color(on ? t.accent : t.dim).child("›››");
  }

  // How long the agent has been in its current state: T+12m, T+1h04.
  elapsed(t, pane, st) {
    if (st !== "working" && st !== "blocked") return null;
    const since = agents().find(a => a.pane === pane)?.since;
    if (!since) return null;
    const m = Math.max(0, Math.floor((Date.now() - since) / 60000));
    const text = m < 60 ? `T+${m}m` : `T+${Math.floor(m / 60)}h${String(m % 60).padStart(2, "0")}`;
    return div().flex_none().font_family(HUD).font_medium().text_size(11)
      .text_color(st === "blocked" ? t.blocked : t.ansi11).child(st === "blocked" ? `WAIT ${text.slice(2)}` : text);
  }

  // How many turns the agent has taken in this session.
  turn(t, address) {
    const n = address ? terminals().find((x) => x.address === address)?.turn : null;
    if (!Number.isFinite(n) || n <= 0) return null;
    return h_flex().flex_none().gap(4).items_center().font_family(HUD).text_size(11)
      .child(div().text_color(t.dim).font_medium().text_size(10).child("TURN"))
      .child(div().text_color(t.foreground).child(String(n)));
  }

  gitChip(t, pane, branch, on) {
    const g = this.git;
    const parts = [this.field(t, "BR", on), h_flex().gap(5).items_center().text_color(on ? t.ansi11 : t.muted).child(`⎇ ${branch}`)];
    if (g?.ahead) parts.push(div().text_color(t.ansi6).child(`↑${g.ahead}`));
    if (g?.behind) parts.push(div().text_color(t.ansi3).child(`↓${g.behind}`));
    if (g?.dirty) parts.push(div().text_color(t.accent).child(`●${g.dirty}`));
    return h_flex().id(`mf-git-${pane}`).flex_none().max_w(320).gap(6).items_center().px(6).h(20)
      .font_family(HUD).text_size(12).cursor_pointer()
      .hover(s => s.bg(t.hover))
      .tooltip(g ? `${g.dirty} uncommitted · ${g.ahead} ahead · ${g.behind} behind — open Changes` : "Open Changes")
      .on_click((_e, cx) => { cx.stop_propagation(); run("layout.select", { stack: "panel-body", child: "changes" }); run("layout.show", { id: "panel" }); })
      .children(parts);
  }

  scrollChip(t, p) {
    const back = p.scroll?.from_bottom ?? 0;
    if (!back) return null;
    return h_flex().id(`mf-scroll-${p.pane}`).flex_none().gap(5).items_center().px(7).h(18)
      .bg(t.ansi4 + "22").border_1().border_color(t.ansi4 + "77")
      .font_family(HUD).font_medium().text_size(11).text_color(t.ansi12).cursor_pointer()
      .hover(s => s.bg(t.ansi4 + "44"))
      .tooltip("Jump to the end")
      .on_click((_e, cx) => { cx.stop_propagation(); run("terminal.scroll", { to: "bottom", terminal: p.terminal }); })
      .child(`▲ ${back} LINES ⤓`);
  }

  // Copy the terminal's hc address, so it can be pasted straight into `hc` commands.
  copy(address, cx) {
    cx.write_to_clipboard(address);
    this.copied = true; cx.notify();
    cx.timer.after(1200, (cx) => { this.copied = false; cx.notify(); });
  }

  plate(t, pane, address, on) {
    const ok = this.copied;
    const ink = ok ? t.accent_foreground : on ? t.accent_foreground : t.muted;
    // A plate at rest warms with the burn rate, never enough to pass for the focused one.
    const heat = shared("mainframe-ticker.burn") === false ? 0 : Math.min(4, Number(shared("mainframe-ticker.heat")) || 0);
    const bg = ok ? t.done : on ? t.accent : heat && /^#[0-9a-f]{6}/i.test(t.raised) && /^#[0-9a-f]{6}/i.test(t.accent) ? mix(t.raised, t.accent, heat * 0.045) : t.raised;
    // The address always sets the width; hover and copied labels draw over it, so the plate never resizes.
    const over = ok ? "COPIED ✓" : this.plateHover && address ? "⧉ COPY" : null;
    return h_flex().id(`mf-plate-${pane}`).relative().flex_none().min_w(96).h_full().px(10).gap(6).items_center().justify_center()
      .bg(bg).text_color(ink).font_family(HUD).font_semibold().text_size(12).cursor_pointer()
      .when(!on && !ok, el => el.border_r_1().border_color(t.border))
      .tooltip(address ? `Copy ${addressOf(address)}` : "A viewer pane, not a terminal")
      .on_hover((h, cx) => { this.plateHover = h; cx.notify(); })
      .on_click((_e, cx) => { cx.stop_propagation(); if (address) this.copy(address, cx); })
      .child(div().when(Boolean(over), el => el.opacity(0)).child(address ? `⌁ ${addressOf(address)}` : "◇ VIEW"))
      // Hover changes only the label, never the plate's fill: solid plates stay solid.
      .when(Boolean(over), el => el.child(h_flex().absolute().inset_0().items_center().justify_center()
        .text_color(ok || on ? ink : t.accent).child(over)))
      .map(engrave);
  }

  button(t, id, icon, command, args) {
    return div().id(id).flex_none().p(3).text_color(t.dim)
      .hover((s) => s.bg(t.hover).text_color(t.accent))
      .on_click((_e, cx) => { cx.stop_propagation(); run(command, args); })
      .child(svg(`mods/mainframe-pane/${icon}.svg`).size(13));
  }

  hairline(t, bottom, on, zoomed) {
    const edge = () => (bottom ? div().top_0() : div().bottom_0()).absolute();
    const base = edge().left_0().right_0().h(zoomed ? 2 : 1).bg(on || zoomed ? t.accent : t.border);
    if (this.sweep != null) return div().absolute().inset_0()
      .child(edge().left_0().right_0().h(1).bg(t.border))
      .child(edge().left_0().h(2).w(Math.round((this.width ?? 600) * this.sweep)).bg(t.done));
    if (this.slide) {
      // The line drains out of the pane left behind, toward the one it goes to, and fills that one.
      const { p, out, forward } = this.slide, W = this.width ?? 600;
      const k = 1 - (1 - Math.max(0, Math.min(1, p))) ** 3, len = Math.round(W * (out ? 1 - k : k));
      const at = out === forward ? W - len : 0, head = Math.min(36, len);
      return div().absolute().inset_0()
        .child(edge().left_0().right_0().h(1).bg(t.border))
        .child(edge().left(at).w(len).h(2).bg(t.accent))
        .when(!out && p < 1 && len > 0, (el) => el.child(edge().left(forward ? len - head : at).w(head).h(2).bg("#ffffff")));
    }
    if (on && this.lock) {
      const len = this.lock === 1 ? 14 : 48;
      return div().absolute().inset_0()
        .child(edge().left_0().right_0().h(1).bg(t.border))
        .child(edge().left_0().w(len).h(2).bg(t.accent))
        .child(edge().right_0().w(len).h(2).bg(t.accent));
    }
    return base;
  }

  // A new pane's header draws itself in, once: the accent line first, then plate to lamp.
  powerOn(pane, all, cx) {
    known ??= new Set(all.map((p) => p.pane));
    if (known.has(pane)) return;
    known.add(pane);
    if (shared(POWER_ON) === false) return;
    this.scan = 0;
    const task = cx.timer.every(16, (cx) => {
      // The width is known from the first layout on.
      if (!this.width) return;
      this.scan = (this.scan ?? 0) + 0.025;
      if (this.scan >= 1) { this.scan = null; task.cancel(); }
      cx.notify();
    });
  }

  stage(el, from) {
    return this.scan == null ? el : el.opacity(Math.max(0, Math.min(1, (this.scan - from) / 0.45)));
  }

  draw(t, bottom) {
    const reach = Math.round((this.width ?? 0) * (1 - (1 - Math.min(1, this.scan / 0.8)) ** 3));
    const edge = () => div().absolute().map((el) => (bottom ? el.top_0() : el.bottom_0()));
    // The bright head shortens as the line arrives.
    const head = Math.round(48 * (1 - Math.min(1, this.scan / 0.8)));
    return div().absolute().inset_0()
      .child(edge().left_0().right_0().h(1).bg(t.border))
      .child(edge().left_0().w(reach).h(2).bg(t.accent))
      .child(edge().left(Math.max(0, reach - head)).w(Math.min(head, reach)).h(2).bg("#ffffff"));
  }

  lamp(t, pane, st, dotOnly = false) {
    const s = STATUS[st];
    const label = s ? s[0] : "IDLE";
    const color = s ? t[s[1]] : t.dim;
    const dot = div().size(6).flex_none().bg(this.flash ? t.accent_foreground : color);
    return h_flex().id(`mf-lamp-${pane}`).flex_none().gap(6).items_center().px(7).h(18)
      .border_1().border_color(s ? color + "66" : t.border).when(Boolean(s), el => el.bg(color + "14"))
      .when(this.flash, el => el.bg(t.done).border_color(t.done).text_color(t.accent_foreground))
      .font_family(HUD).font_medium().text_size(11).text_color(color)
      .child(glyphsOn() ? agentGlyph(t, st ?? "idle", { ink: this.flash ? t.accent_foreground : undefined, change: this.glyphChanges?.get(pane) })
        : s && s[2] ? dot.loop("opacity", { from: 0.25, to: 1, period: 1100 }) : dot)
      .when(!dotOnly, el => el.child(label))
      .map(engrave);
  }

  render(cx) {
    const pane = props()?.pane;
    const terminalHistory = props()?.terminalHistory === true;
    const all = panes();
    const p = all.find(p => p.pane === pane);
    if (!p) return div();
    const base = theme();
    const background = p.program_background;
    const t = background ? programInk(base, background) : base;
    const title = p.title && p.title !== p.terminal && !/^t\d+$/.test(p.title) ? p.title : null;
    const real = p.name || ((p.program?.agent || p.program?.shell) && p.program.name) || title || p.program?.name || "terminal";
    const masked = hidden();
    const name = !masked || !p.terminal ? real : p.name ? alias.label(p.name, p.program?.name) : p.program?.name || "terminal";
    const where = masked ? alias.path(p.cwd, home(), spaces().find((s) => s.tabs?.some((c) => c.id === p.tab))?.name) : folder(p.cwd);
    const branch = masked ? alias.branch(p.branch) : p.branch;
    if (!checking()) {
      this.poll(cx, false);
      changed(this, pane, p.status ?? "idle", cx);
      this.powerOn(pane, all, cx);
    }
    // A finish flashes the lamp once, on the transition only.
    if (this.last !== null && this.last !== p.status && p.status === "done" && !checking()) {
      this.flash = true;
      cx.timer.after(1800, (cx) => { this.flash = false; cx.notify(); });
      // Hand-off: a green line sweeps the pane's edge, then retracts into the usual hairline.
      this.sweep = 0;
      const task = cx.timer.every(16, (cx) => {
        this.sweep = Math.min(1, (this.sweep ?? 0) + 0.07);
        if (this.sweep >= 1) { task.cancel(); cx.timer.after(900, (cx) => { this.sweep = null; cx.notify(); }); }
        cx.notify();
      });
    }
    const mates = all.filter(o => o.tab === p.tab), holder = mates.find(o => o.focused)?.pane;
    const held = trail.get(p.tab);
    if (holder && held?.now !== holder) trail.set(p.tab, { was: held?.now, now: holder });
    const ends = trail.get(p.tab), forward = ends ? heading(mates, ends.was, ends.now) : null;
    if (!checking() && this.wasOn !== undefined && this.wasOn !== p.focused && forward !== null && (ends.was === pane || ends.now === pane)) {
      this.slideTask?.cancel();
      // The new pane's line starts as the old one's is half gone.
      const slide = this.slide = { p: p.focused ? -0.5 : 0, out: !p.focused, forward };
      const task = this.slideTask = cx.timer.every(16, (cx) => {
        slide.p += 0.09;
        if (slide.p >= 1) { task.cancel(); if (this.slide === slide) this.slide = null; }
        cx.notify();
      });
    }
    // Lock-on: focus from another tab lands as corner ticks first, then the full line.
    else if (this.wasOn === false && p.focused && !checking()) {
      this.lock = 1;
      cx.timer.after(70, (cx) => { this.lock = 2; cx.notify(); });
      cx.timer.after(150, (cx) => { this.lock = null; cx.notify(); });
    }
    this.wasOn = p.focused;
    this.last = p.status;
    const bottom = paneFrame(layout())?.header?.position === "bottom";
    const siblings = all.filter(o => o.tab === p.tab);
        const on = p.focused;
    const quiet = layoutOptions()?.hud === "quiet";
    const pic = icon(p.program, 13, on ? t.accent : t.dim);
    // Narrow split panes shed readouts in order of least use; plate and lamp stay to the end.
    const w = this.width ?? 9999;
    const fit = { turn: w >= 760, elapsed: w >= 640, chevrons: w >= 560, loc: w >= 500, git: w >= 440, sys: w >= 380 };
    // Hover controls win over readouts: in a narrow pane, hovering trims the lamp to its dot.
    const tight = this.hovered && w < 520;
    return h_flex()
      .id(`pane-head-${pane}`)
      .relative().size_full().pl(0).pr(10).gap(8).items_center()
      .when(!background, el => el.bg(on ? t.raised : t.chrome))
      .text_size(12.5)
      .on_size_change((size, cx) => { const nw = Math.round(size.width); if (nw !== this.width) { this.width = nw; cx.notify(); } })
      .on_hover((hovered, cx) => { this.hovered = hovered; cx.notify(); })
      .on_click(() => run("pane.focus", { pane }))
      .when(Boolean(p.terminal) && terminalHistory, el => el.child(terminalHistoryTarget(bottom)))
      .child(this.stage(this.plate(t, pane, p.terminal, on), 0))
      // The focused plate ends in a diagonal cut.
      .when(on || this.copied, el => el.child(svg("mods/mainframe-pane/chamfer.svg").w(10).h_full().flex_none().ml(-8).mr(2).text_color(this.copied ? t.done : t.accent)))
      .when(!quiet && fit.chevrons, el => el.child(this.chevrons(t, p.status, on)))
      .when(fit.sys, el => el.child(this.stage(this.field(t, "SYS", on), 0.2)))
      .when(Boolean(pic), el => el.child(this.stage(div().flex_none().child(pic), 0.25)))
      .child(this.stage(div().flex_shrink_1().min_w(0).truncate().max_w(260).font_family(HUD).font_semibold().text_size(12.5)
        .text_color(on ? t.foreground : t.muted).child(String(name).toUpperCase()), 0.25))
      .child(h_flex().flex_1().min_w(0).gap(10).items_center().text_size(12)
        .when(fit.loc && Boolean(where), el => el.child(this.field(t, "LOC", on))
          .child(div().flex_shrink_1().truncate().font_family(HUD).text_color(on ? t.ansi14 : t.muted).child(decode(this, "where", where, cx))))
        .when(fit.git && Boolean(branch), el => el.child(this.gitChip(t, pane, decode(this, "branch", branch, cx), on)))
        .map(el => this.stage(el, 0.4)))
      .when(Boolean(this.scrollChip(t, p)), el => el.child(this.scrollChip(t, p)))
      .when(p.zoomed, el => el.child(h_flex().id(`ph-zoomed-${pane}`).flex_none().h(18).px(7).items_center()
        .bg(t.accent).font_family(HUD).font_semibold().text_size(11).text_color(t.accent_foreground).cursor_pointer()
        .tooltip("Show all panes")
        .on_click((_e, cx) => { cx.stop_propagation(); run("pane.zoom", { pane }); })
        .child(`ZOOM 1/${siblings.length}`).map(engrave)))
      .when(this.hovered, el => el
        .child(this.button(t, `ph-r-${pane}`, "split-right", "pane.split", { direction: "right", pane }))
        .child(this.button(t, `ph-d-${pane}`, "split-down", "pane.split", { direction: "down", pane }))
        .child(this.button(t, `ph-z-${pane}`, p.zoomed ? "unzoom" : "zoom", "pane.zoom", { pane }))
        .child(this.button(t, `ph-x-${pane}`, "close", "pane.close", { pane })))
      .when(!quiet && fit.turn && Boolean(this.turn(t, p.terminal)), el => el.child(this.turn(t, p.terminal)))
      .when(!quiet && fit.elapsed && Boolean(this.elapsed(t, pane, p.status)), el => el.child(this.elapsed(t, pane, p.status)))
      .child(this.stage(this.lamp(t, pane, p.status, tight), 0.55))
      // signal hairline along the terminal-facing edge
      .child(this.scan == null ? this.hairline(t, bottom, on, p.zoomed) : this.draw(t, bottom));
  }
}
