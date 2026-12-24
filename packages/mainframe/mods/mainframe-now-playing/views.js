// Rendering for the status strip and the player overlay, in the Mainframe chrome:
// slanted engraved plate, dim field labels, // section heads, square keys, segmented meters.
import { div, svg, image } from "gpui-kit";
import { h_flex, v_flex, Slider, SliderTrack, SliderIndicator, SliderThumb } from "gpui-base";
import { settings, window } from "herdr";
import { liner, play } from "./liner.js";

const STATUS_SCROLL_PAUSE_MS = 2000;
const HUD = "IBM Plex Mono";
const DATA = "Iosevka Term SS08";
const icon = (name, size) => svg("mods/mainframe-now-playing/" + name + ".svg").size(size).flex_none();
const label = (text, size, color) => div().min_w(0).truncate().text_size(size).text_color(color).child(text);
const field = (text, color) => div().flex_none().font_family(HUD).font_medium().text_size(10).text_color(color).child(text);

// A light line on top and a dark one below, so chips read as raised metal.
const engrave = el => el.relative()
  .child(div().absolute().top_0().left_0().right_0().h(1).bg("#ffffff14"))
  .child(div().absolute().bottom_0().left_0().right_0().h(1).bg("#00000055"));

const cells = (t, n, frac, color) => h_flex().h_full().w_full().gap(1)
  .children(Array.from({ length: n }, (_, i) => div().flex_1().h_full().bg((i + 0.5) / n <= frac ? color : t.border)));

function scrollDistance(textWidth, clipWidth, zoom) {
  if (!textWidth || !clipWidth) return 0;
  return Math.max(0, (textWidth - clipWidth) / (zoom || 1));
}

function scrollStatus(line, m, distance, cx) {
  if (distance <= 1 || window()?.visible === false) {
    m.motion = null;
    return;
  }
  if (m.motion?.distance !== distance) m.motion = { distance, offset: 0 };
  const motion = m.motion;
  const duration = Math.max(2000, Math.ceil(distance * 90));
  line.left(motion.offset).transition("left", { duration, easing: "ease-in-out" });
  if (motion.pending) return;
  motion.pending = true;

  // GPUI moves the label. Wake the view only to send the next destination.
  cx.spawn(async cx => {
    await cx.sleep(STATUS_SCROLL_PAUSE_MS + (motion.started ? duration : 0));
    if (m.motion !== motion) return;
    if (window()?.visible === false) {
      m.motion = null;
      return;
    }
    motion.offset = motion.offset === 0 ? -distance : 0;
    motion.started = true;
    motion.pending = false;
    cx.notify();
  });
}

// Measure the natural unwrapped label and the actual space left by its siblings.
function marquee(v, id, text, size, color, { bold = false, statusContext } = {}) {
  let m = v.marquees.get(id);
  if (!m || m.text !== text) {
    if (m) m.motion = null;
    m = { text, generation: (m?.generation ?? 0) + 1 };
    v.marquees.set(id, m);
  }
  const key = id + "-" + m.generation;
  const measure = part => (bounds, cx) => {
    if (v.marquees.get(id) !== m || bounds.width === m[part]) return;
    m[part] = bounds.width;
    cx.notify();
  };
  const distance = scrollDistance(m.natural, m.clip, settings()?.zoom);
  const line = div().id(key + "-text").flex_none().relative().whitespace_nowrap()
    .text_size(size).text_color(color).when(bold, el => el.font_semibold())
    .on_size_change(measure("natural")).child(text);
  if (statusContext) scrollStatus(line, m, distance, statusContext);
  else if (distance > 1) line.loop("left", { from: 0, to: -distance, period: Math.max(2600, distance * 75), easing: "linear" });
  return h_flex().id(key + "-clip").w_full().min_w(0).overflow_hidden()
    .on_size_change(measure("clip")).child(line);
}

function button(t, id, title, action, { glyph, w = 26, h = 22, primary = false, disabled = false, text } = {}) {
  let el = h_flex().id(id).h(h).min_w(w).flex_none().items_center().justify_center()
    .bg(primary ? t.selected : t.raised).border_1().border_color(primary ? t.accent : t.border)
    .font_family(HUD).font_semibold().text_size(11).text_color(primary ? t.accent : t.foreground)
    .role("button").accessibility_label(title).tooltip(title);
  if (text) el = el.px(6).child(text);
  if (glyph) el = el.child(icon(glyph, h >= 30 ? 16 : 12).text_color(primary ? t.accent : t.foreground));
  if (disabled) return engrave(el.opacity(0.4));
  return engrave(el.cursor_pointer().hover(s => s.bg(t.hover).border_color(t.accent))
    .on_click((_e, cx) => { cx.stop_propagation(); action(cx); }));
}

function controls(v, t, small) {
  const s = v.player;
  const group = h_flex().items_center().gap(small ? 2 : 6).flex_none();
  const items = [
    ["previous", "previous", "Previous track", !s.track || !s.canPrevious],
    ["toggle", s.playing ? "pause" : "play", s.playing ? "Pause" : "Play", !s.track],
    ["next", "next", "Next track", !s.track || !s.canNext],
  ];
  for (const [cmd, glyph, tip, disabled] of items) {
    const action = cmd === "toggle" && s.track ? (s.playing ? "pause" : "play") : cmd;
    group.child(button(t, cmd, tip, cx => v.control(action, cx), {
      glyph, disabled,
      w: small ? 24 : cmd === "toggle" ? 52 : 40, h: small ? 20 : 32, primary: cmd === "toggle" && s.playing,
    }));
  }
  return group;
}

export function playingMark(playing, accent, restingColor) {
  const bars = h_flex().flex_none().gap(2).h(13).items_end();
  for (const [i, height] of [7, 12, 9].entries()) {
    bars.child(div().id("beat-" + i).w(3).h(height).bg(playing ? accent : restingColor)
      .when(playing, el => el.loop("height", { from: 3, to: height, period: 700 + i * 190 })));
  }
  return bars;
}

export function statusBar(v, t, cx) {
  const s = v.player;
  const bar = h_flex().size_full().min_w(0).px(3).gap(4).items_center().bg(t.chrome).border_l(1).border_color(t.border);
  const open = h_flex().id("open-now-playing").h_full().min_w(0).flex_1().items_center().gap(6).px(3)
    .cursor_pointer().role("button").accessibility_label("Open Now Playing")
    .hover(h => h.bg(t.hover)).on_click(() => v.openPanel());
  // Collapsed to a launcher there is room for the meter only.
  if (s.track || s.error) open.child(field("AUD", t.dim));
  open.child(playingMark(s.playing, t.ansi2, t.dim));
  if (s.track) {
    const song = [s.track.title, s.track.artist].filter(Boolean).join(" · ");
    open.tooltip(song + " — Open player").child(div().flex_1().min_w(0).font_family(DATA)
      .child(marquee(v, "status-title", song, 11.5, s.playing ? t.ansi2 : t.muted, { statusContext: cx })));
  } else {
    const m = v.marquees.get("status-title");
    if (m) m.motion = null;
    open.tooltip(s.error ? "Now Playing — " + s.error : "Now Playing — nothing playing");
    if (s.error) open.child(field("BUS OFFLINE", t.working));
  }
  bar.child(open);
  if (s.track) bar.child(controls(v, t, true));
  return bar;
}

function volume(v, t) {
  const level = v.dragVolume ?? v.player.volume ?? 0;
  return h_flex().gap(12).items_center().h(24)
    .child(field("VOL", t.dim))
    .child(div().flex_1().min_w(0).relative().h(20)
      .child(div().absolute().left_0().right_0().top(5).h(10).child(cells(t, 16, level / 100, t.accent)))
      .child(div().absolute().top_0().left_0().right_0().child(Slider.new(v.volume).w_full().child(
        SliderTrack.new(v.volume).h(20).w_full().flex().items_center().cursor_pointer().child(
          SliderIndicator.new(v.volume).relative().w_full().h(10).bg("#00000000")
            .range_style(fill => fill.bg("#00000000"))
            .child(SliderThumb.new(v.volume).id("volume-thumb").w(3).h(14).bg(t.foreground).ml(-1).mt(-2)))))))
    .child(div().w(36).text_right().font_family(DATA).text_size(11.5).text_color(t.muted).child(level + "%"));
}

function clock(seconds) {
  const whole = Math.max(0, Math.floor(seconds || 0));
  return Math.floor(whole / 60) + ":" + String(whole % 60).padStart(2, "0");
}

export function panel(v, t) {
  const s = v.player, track = s.track;
  const status = s.error ? "OFFLINE" : s.playing ? "PLAY" : track ? "PAUSE" : "STBY";
  const lampColor = s.playing ? t.ansi2 : s.error ? t.working : t.dim;
  const title = track?.title || "NO SIGNAL";
  const subtitle = track ? track.artist : (s.error || (s.players?.length ? "Nothing queued in " + playerName(s) : "Start media in any player"));
  const root = v_flex().id("now-playing-panel").size_full().min_h(0).bg(t.popover).border(1).border_color(t.border).text_color(t.foreground)
    .track_focus(v.focus).on_key_down((e, cx) => v.key(e, cx));
  const head = h_flex().h(30).flex_none().pr(4).gap(8).items_center().bg(t.raised).border_b(1).border_color(t.accent)
    .child(engrave(h_flex().h_full().flex_none().px(10).items_center().bg(t.accent).text_color(t.accent_foreground)
      .font_family(HUD).font_semibold().text_size(12).child("NOW PLAYING")))
    .child(svg("mods/mainframe-now-playing/chamfer.svg").w(10).h_full().flex_none().ml(-9).text_color(t.accent))
    .child(div().flex_1())
    .child(h_flex().flex_none().h(18).px(6).gap(5).items_center().border_1().border_color(lampColor)
      .font_family(HUD).font_semibold().text_size(10).text_color(lampColor)
      .child(div().size(6).bg(lampColor)).child(status))
    .child(button(t, "close", "Close (Esc)", () => v.closePanel(), { text: "×", h: 20, w: 22 }));
  const signal = h_flex().h(16).flex_none().gap(6).items_center().font_family(HUD).text_size(10)
    .child(div().w(3).h(10).bg(t.accent))
    .child(div().font_semibold().child("SIGNAL"))
    .child(div().text_color(t.border).child("//"))
    .child(div().text_color(t.muted).child(playerName(s).toUpperCase()))
    .child(div().flex_1().h(1).bg(t.border))
    .child(playingMark(s.playing, t.ansi2, t.dim));
  const info = v_flex().flex_1().min_w(0).gap(5).font_family(DATA)
    .child(marquee(v, "player-title", title, 19, track ? t.ansi2 : t.muted, { bold: true }));
  if (subtitle) info.child(track ? marquee(v, "player-artist", subtitle, 14, t.foreground) :
    div().text_size(12).text_color(t.dim).child(subtitle));
  if (track?.album && track.album !== title) info.child(label(track.album, 11, t.dim).tooltip(track.album));
  const hero = v_flex().flex_none().px(14).py(10).gap(10).bg(t.surface).child(signal)
    .child(h_flex().gap(14).items_center().child(
      div().flex_none().p(2).border_1().border_color(t.border)
        .child((v.cover ? image(v.cover) : icon("record", 80).text_color(t.dim)).size(80).flex_none())).child(info));
  if (track?.length > 0) {
    const fraction = Math.min(1, Math.max(0, v.position() / track.length));
    const time = seconds => div().flex_none().font_family(DATA).text_size(11.5).text_color(t.muted).child(clock(seconds));
    hero.child(h_flex().gap(8).items_center().h(14).child(field("POS", t.dim)).child(time(v.position()))
      .child(div().flex_1().min_w(0).h(8).child(cells(t, 40, fraction, t.ansi2)))
      .child(time(track.length)));
  }
  const deck = h_flex().h(52).flex_none().px(14).gap(14).items_center().bg(t.chrome)
    .child(controls(v, t, false));
  if (track) deck.child(div().flex_1().min_w(0).child(volume(v, t)));
  // Player switcher: only drawn when the bus actually offers a choice.
  const others = (s.players ?? []).filter(p => p.bus !== s.bus);
  if (others.length) {
    deck.child(button(t, "switch-player", "Control " + others.map(p => playerName(p)).join(" / ") + " instead",
      cx => v.cyclePlayer(cx), { text: "⇄ SRC", h: 24 }));
  }
  const foot = h_flex().h(26).flex_none().px(12).gap(8).items_center().justify_between().border_t(1).border_color(t.border)
    .children(v.liner ? [liner(v, t)] : [
      field("SPACE  ← →  ↑ ↓", t.dim),
      h_flex().flex_none().gap(8).items_center()
        .child(field("VIA MPRIS", t.dim))
        // Unmarked on purpose.
        .child(h_flex().id("stamp").gap(8).items_center()
          .on_click((_e, cx) => play(v, { loaded: Boolean(track), playing: s.playing, time: v.position(), length: track?.length, volume: s.volume }, cx))
          .child(svg("mods/mainframe-now-playing/barcode.svg").w(30).h(10).text_color(t.ansi2))
          .child(div().w(3).h(10).bg(t.accent))
          .child(field("MF·2049", t.ansi2)))]);
  return root.child(head).child(hero).child(deck).child(div().flex_1()).child(foot);
}

export function playerName(s) {
  const id = s?.identity ?? "";
  return id ? id[0].toUpperCase() + id.slice(1) : "—";
}
