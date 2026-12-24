// The built-in look: a Mainframe deck. Everything the skinned window offers is here too: shuffle, repeat, EQ and
// playlist toggles, balance, elapsed/remaining, the visualizer modes, shade, and the skin switch.

import { div } from "gpui-kit";
import { theme } from "herdr";
import { v_flex, h_flex } from "gpui-base";
import { mmss, VIS_MODES } from "./panels.js";
import { liner, play } from "./liner.js";
import { HUD, DATA, header, section, key, cells, chevrons, lamp, field, readout, stamp, pad } from "./mf.js";

const BARS = 30;
const stop = (_e, cx) => cx.stop_propagation();
const SOURCE = { yt: "YOUTUBE", sp: "SPOTIFY", file: "LOCAL" };

export function classicMain(p) {
  const t = theme(), s = p.state, set = p.set, live = t.ansi2;
  const dragging = (kind) => (p.drag?.kind === kind ? p.drag.frac : null);
  const seekFrac = dragging("seek") ?? (s.length > 0 ? s.time / s.length : 0);
  const shown = set.remaining && s.length > 0 && s.time >= 0 ? s.length - s.time : s.time;
  const clock = `${set.remaining && s.time >= 0 ? "-" : ""}${mmss(shown)}`;
  const title = s.title || "NO SIGNAL";
  const state = s.playing ? ["PLAY", live] : s.paused ? ["HOLD", t.accent] : ["STBY", t.dim];
  const queued = p.queue.length, at = p.queue.findIndex((e) => e.current);

  // A meter that sets something: press or drag anywhere on it.
  const meter = (id, n, frac, color, apply, from) => div().id(id).h(9).flex_1().cursor_pointer()
    .on_mouse_down("left", (e, cx) => p.startDrag(id, e, apply, cx))
    .child(cells(t, n, Math.max(0, Math.min(1, frac)), color, from));

  const head = header(t, "⌁ DECK")
    .child(chevrons(t, s.playing))
    .child(div().flex_1())
    .child(lamp(t, state[0], state[1]))
    .child(key(t, "skin", "SKIN", (cx) => p.nextSkin(cx), false, "Next skin"))
    .child(key(t, "store", "STORE", () => p.openStore(), false, "Skin store"))
    .child(key(t, "shade", set.shade ? "▾" : "▴", (cx) => p.save({ shade: !set.shade }, cx), false, "Shade"))
    .child(key(t, "minimize", "–", () => p.minimize(), false, "Minimise — the music plays on"))
    .child(key(t, "close", "×", () => p.closeWindow(), false, "Close player, stopping the music"));

  // Shaded: one strip with the essentials.
  if (set.shade) return v_flex().id("classic").w(380).text_color(t.foreground)
    .child(head)
    .child(h_flex().h(30).px(8).gap(8).items_center().bg(t.background)
      .child(div().flex_none().font_family(DATA).text_size(14).font_bold().text_color(live).child(clock))
      .child(div().flex_1().min_w(0).truncate().font_family(DATA).text_size(12).text_color(live).child(title))
      .child(key(t, "s-prev", "|◀", (cx) => p.transport("prev", cx), false, "Previous"))
      .child(key(t, "s-play", s.playing ? "❚❚" : "▶", (cx) => p.transport("toggle", cx), s.playing, "Play or pause"))
      .child(key(t, "s-next", "▶|", (cx) => p.transport("next", cx), false, "Next")));

  // The marquee scrolls a title too long for the readout back and forth, natively.
  const width = 222, chars = Math.floor(width / 7);
  const marquee = div().id("marquee").w(width).h(17).overflow_hidden().relative()
    .child(div().id(`marquee-${title}`).absolute().top(0).font_family(DATA).text_size(13).font_bold()
      .text_color(s.title ? live : t.dim).whitespace_nowrap()
      .when(title.length > chars && s.playing, (el) => el.loop("left", { from: 0, to: -(title.length - chars) * 7, period: title.length * 260, easing: "linear" }))
      .child(title));
  // Bars: motion only (mpv hands out no spectrum). Meter: mpv's live levels, left and right.
  const vis = set.vis === "bars"
    ? h_flex().h(20).w_full().gap(2).items_end().children(Array.from({ length: BARS }, (_, i) =>
      div().id(`bar-${i}`).flex_1().h(2).bg(s.playing ? t.accent : t.border)
        .when(s.playing, (el) => el.loop("height", { from: 2, to: 5 + ((i * 7) % 15), period: 380 + ((i * 97) % 520) }))))
    : set.vis === "meter"
      ? v_flex().h(20).w_full().gap(3).justify_center().children(p.levels.map((lv, i) =>
        h_flex().h(7).gap(6).items_center().child(field(t, i ? "R" : "L"))
          .child(div().flex_1().h_full().child(cells(t, 36, lv, i ? t.accent : live)))))
      : h_flex().h(20).items_center().child(field(t, "VIS OFF"));

  const screen = v_flex().id("lcd").px(8).py(6).gap(5).bg(t.background).border_b(1).border_color(t.border)
    .child(section(t, "SIGNAL", queued ? `${pad(at + 1)}/${pad(queued)}` : "00"))
    .child(h_flex().gap(10).items_center()
      .child(div().id("clock").w(120).flex_none().font_family(DATA).text_size(28).font_bold().text_color(s.title ? live : t.dim)
        .on_mouse_down("left", stop).role("button").accessibility_label(set.remaining ? "Show elapsed time" : "Show remaining time")
        .on_click((_e, cx) => p.save({ remaining: !set.remaining }, cx))
        .child(clock))
      .child(v_flex().flex_1().min_w(0).gap(3)
        .child(marquee)
        .child(h_flex().gap(10)
          .child(readout(t, "SRC", SOURCE[s.origin] ?? "---"))
          .child(readout(t, "RATE", s.kbps ? `${s.kbps}K` : "---"))
          .child(readout(t, "CH", s.channels >= 2 ? "ST" : s.channels === 1 ? "MO" : "--")))))
    .child(div().id("vis").w_full().on_mouse_down("left", stop).role("button").accessibility_label("Change visualizer")
      .on_click((_e, cx) => p.audio({ vis: VIS_MODES[(VIS_MODES.indexOf(set.vis) + 1) % VIS_MODES.length] }, cx))
      .child(vis))
    .child(h_flex().gap(8).items_center()
      .child(field(t, "POS"))
      .child(meter("seek", 48, seekFrac, live, (f, done, cx) => { if (done) p.seek(f, cx); }))
      .child(div().flex_none().font_family(DATA).text_size(11.5).text_color(t.muted).child(mmss(s.length))));

  const vol = dragging("vol") ?? s.volume / 100, bal = dragging("bal") ?? (set.balance + 1) / 2;
  const deck = v_flex().px(8).py(7).gap(7).bg(t.chrome).border_b(1).border_color(t.border)
    .child(h_flex().gap(3).items_center()
      .child(key(t, "prev", "|◀", (cx) => p.transport("prev", cx), false, "Previous"))
      .child(key(t, "play", "▶", (cx) => p.transport("play", cx), s.playing, "Play"))
      .child(key(t, "pause", "❚❚", (cx) => p.transport("pause", cx), s.paused, "Pause"))
      .child(key(t, "stop", "■", (cx) => p.transport("stop", cx), false, "Stop"))
      .child(key(t, "next", "▶|", (cx) => p.transport("next", cx), false, "Next"))
      .child(div().flex_1())
      .child(key(t, "shuffle", "SHF", (cx) => p.toggleShuffle(cx), set.shuffle, "Shuffle"))
      .child(key(t, "repeat", "RPT", (cx) => p.toggleRepeat(cx), set.repeat, "Repeat"))
      .child(key(t, "eq", "EQ", (cx) => p.save({ eqOpen: !set.eqOpen }, cx), set.eqOpen, "Equalizer"))
      .child(key(t, "pl", "PL", (cx) => p.save({ plOpen: !set.plOpen }, cx), set.plOpen, "Playlist")))
    .child(h_flex().gap(8).items_center()
      .child(field(t, "VOL"))
      .child(meter("vol", 24, vol, t.accent, (f, done, cx) => { p.state.volume = Math.round(f * 100); if (done) p.volume(f * 100, cx); }))
      .child(div().w(24).flex_none().font_family(DATA).text_size(11).text_color(t.muted).child(String(Math.round(vol * 100))))
      .child(field(t, "BAL"))
      .child(div().w(84).flex().child(meter("bal", 13, bal, t.accent, (f, done, cx) => {
        const b = Math.abs(f * 2 - 1) < 0.08 ? 0 : f * 2 - 1;
        p.set.balance = b;
        if (done) p.audio({ balance: b }, cx);
      }, 0.5))));

  return v_flex().id("classic").w(380).text_color(t.foreground).child(head).child(screen).child(deck)
    .child(h_flex().h(20).px(8).items_center().justify_between().bg(t.chrome).border_b(1).border_color(t.border)
      .children(p.liner ? [liner(p, t)] : [
        readout(t, "OUT", p.engine === "spotify" ? "SPOTIFY" : "MPV // LOCAL", t.muted),
        // Unmarked on purpose.
        div().id("stamp").on_mouse_down("left", stop).on_click((_e, cx) => play(p, { loaded: Boolean(s.title), playing: s.playing, time: s.time,
          length: s.length, volume: s.volume, repeat: set.repeat, more: at < 0 ? 0 : queued - at - 1 }, cx)).child(stamp(t))]));
}
