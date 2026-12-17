// Rendering for the status strip and the player overlay. Adapted from
// powertools' spotify-mini views, with hardcoded brand colors replaced by
// theme() so the mod follows the mainframe phosphor look, the macOS-only
// Like machinery dropped (MPRIS has no such concept), and a player
// selector added for the multi-player world MPRIS lives in.
import { div, svg, image } from "gpui-kit";
import { h_flex, v_flex, Slider, SliderTrack, SliderIndicator, SliderThumb } from "gpui-base";
import { settings, window } from "herdr";

const STATUS_SCROLL_PAUSE_MS = 2000;
const icon = (name, size) => svg("mods/mainframe-now-playing/" + name + ".svg").size(size).flex_none();
const label = (text, size, color) => div().min_w(0).truncate().text_size(size).text_color(color).child(text);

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

function button(t, id, title, action, { glyph, size = 24, primary = false, disabled = false, pressed = false, text } = {}) {
  let el = h_flex().id(id).h(size).flex_none().items_center().justify_center().rounded(primary ? size / 2 : 5)
    .text_size(12).gap(6).text_color(primary ? t.accent_foreground : t.foreground)
    .role("button").accessibility_label(title).tooltip(title);
  el = text ? el.px(8) : el.w(size);
  if (primary) el = el.bg(t.accent);
  else if (pressed) el = el.bg(t.hover);
  if (glyph) el = el.child(icon(glyph, size >= 36 ? 19 : 14));
  if (text) el = el.child(text);
  if (disabled) return el.opacity(0.4);
  return el.cursor_pointer().hover(s => primary ? s.opacity(0.85) : s.bg(t.hover))
    .on_click((_e, cx) => { cx.stop_propagation(); action(cx); });
}

function controls(v, t, small) {
  const s = v.player;
  const group = h_flex().items_center().gap(small ? 1 : 6).flex_none();
  const items = [
    ["previous", "previous", "Previous track", !s.track || !s.canPrevious],
    ["toggle", s.playing ? "pause" : "play", s.playing ? "Pause" : "Play", !s.track],
    ["next", "next", "Next track", !s.track || !s.canNext],
  ];
  for (const [cmd, glyph, tip, disabled] of items) {
    const action = cmd === "toggle" && s.track ? (s.playing ? "pause" : "play") : cmd;
    group.child(button(t, cmd, tip, cx => v.control(action, cx), {
      glyph, disabled,
      size: small ? 27 : cmd === "toggle" ? 46 : 36, primary: !small && cmd === "toggle",
    }));
  }
  return group;
}

export function playingMark(playing, accent, restingColor) {
  const bars = h_flex().flex_none().gap(2).h(13).items_end();
  for (const [i, height] of [7, 12, 9].entries()) {
    bars.child(div().id("beat-" + i).w(2).h(height).rounded(1).bg(playing ? accent : restingColor)
      .when(playing, el => el.loop("height", { from: 3, to: height, period: 700 + i * 190 })));
  }
  return bars;
}

export function statusBar(v, t, cx) {
  const s = v.player;
  const bar = h_flex().size_full().min_w(0).px(3).items_center().bg(t.chrome);
  const open = h_flex().id("open-now-playing").h_full().min_w(0).flex_1().items_center().gap(6).px(3).rounded(4)
    .cursor_pointer().role("button").accessibility_label("Open Now Playing")
    .hover(h => h.bg(t.hover)).on_click(() => v.openPanel())
    .child(playingMark(s.playing, t.accent, t.dim));
  if (s.track) {
    const song = [s.track.title, s.track.artist].filter(Boolean).join(" · ");
    open.tooltip(song + " — Open player").child(div().flex_1().min_w(0)
      .child(marquee(v, "status-title", song, 11.5, t.foreground, { statusContext: cx })));
  } else {
    const m = v.marquees.get("status-title");
    if (m) m.motion = null;
    open.tooltip(s.error ? "Now Playing — " + s.error : "Now Playing — nothing playing");
    if (!s.track) open.child(div().flex_1().min_w(0).px(1)
      .child(label(s.error ? "media bus offline" : "nothing playing", 11, t.dim)));
  }
  bar.child(open);
  if (s.track) bar.child(controls(v, t, true));
  return bar;
}

function volume(v, t) {
  const level = v.dragVolume ?? v.player.volume ?? 0;
  return h_flex().gap(12).items_center().h(24)
    .child(label("Volume", 12, t.muted))
    .child(div().flex_1().min_w(0).child(Slider.new(v.volume).w_full().child(
      SliderTrack.new(v.volume).h(20).w_full().flex().items_center().cursor_pointer().child(
        SliderIndicator.new(v.volume).relative().w_full().h(4).rounded(2).bg(t.border)
          .range_style(fill => fill.bg(t.accent).rounded(2))
          .child(SliderThumb.new(v.volume).id("volume-thumb").size(12).rounded(6).bg(t.foreground).ml(-6).mt(-4))))))
    .child(div().w(36).text_right().text_size(11).text_color(t.muted).child(level + "%"));
}

function clock(seconds) {
  const whole = Math.max(0, Math.floor(seconds || 0));
  return Math.floor(whole / 60) + ":" + String(whole % 60).padStart(2, "0");
}

export function panel(v, t) {
  const s = v.player, track = s.track;
  const status = s.error ? "Unavailable" : s.playing ? "Now playing" :
    track ? "Paused" : s.players?.length ? "Idle" : "No players";
  const title = track?.title || "Now Playing";
  const subtitle = track ? track.artist : (s.error || (s.players?.length ? "Nothing queued in " + playerName(s) : "Start media in any player"));
  const root = v_flex().id("now-playing-panel").size_full().min_h(0).bg(t.popover).text_color(t.foreground)
    .track_focus(v.focus).on_key_down((e, cx) => v.key(e, cx));
  const head = h_flex().h(40).flex_none().px(14).gap(10).items_center().bg(t.chrome)
    .child(label("NOW PLAYING", 11, t.muted).font_semibold())
    .child(div().flex_1())
    .child(playingMark(s.playing, t.accent, t.dim)).child(label(status, 11, t.muted))
    .child(button(t, "close", "Close (Esc)", () => v.closePanel(), { text: "×" }));
  const info = v_flex().flex_1().min_w(0).gap(5)
    .child(marquee(v, "player-title", title, 20, t.foreground, { bold: true }));
  if (subtitle) info.child(track ? marquee(v, "player-artist", subtitle, 14, t.muted) :
    div().text_size(12).text_color(t.dim).child(subtitle));
  if (track?.album && track.album !== title) info.child(label(track.album, 11, t.dim).tooltip(track.album));
  const hero = v_flex().flex_none().px(16).py(12).gap(10).bg(t.surface)
    .child(h_flex().gap(16).items_center().child(
      (v.cover ? image(v.cover) : icon("record", 88)).size(88).flex_none().rounded(4)).child(info));
  if (track?.length > 0) {
    const fraction = Math.min(1, Math.max(0, v.position() / track.length));
    hero.child(h_flex().gap(8).items_center().h(13)
      .child(label(clock(v.position()), 10, t.muted))
      .child(div().flex_1().min_w(0).h(3).rounded(2).bg(t.border)
        .child(div().w((fraction * 100) + "%").h_full().rounded(2).bg(t.accent)))
      .child(label(clock(track.length), 10, t.muted)));
  }
  const deck = h_flex().h(62).flex_none().px(16).gap(16).items_center().bg(t.chrome)
    .child(controls(v, t, false));
  if (track) deck.child(div().flex_1().min_w(0).child(volume(v, t)));
  // Player switcher: only drawn when the bus actually offers a choice.
  const others = (s.players ?? []).filter(p => p.bus !== s.bus);
  if (others.length) {
    deck.child(h_flex().gap(4).items_center()
      .child(label(playerName(s), 11, t.muted))
      .child(button(t, "switch-player", "Control " + others.map(p => playerName(p)).join(" / ") + " instead",
        cx => v.cyclePlayer(cx), { text: "⇄" })));
  }
  return root.child(head).child(hero).child(deck)
    .child(h_flex().h(34).px(12).items_center().justify_between().border_t(1).border_color(t.border)
      .child(label("space · ← → · ↑ ↓ while open", 10, t.dim))
      .child(label("via MPRIS — " + playerName(s), 10, t.dim)));
}

export function playerName(s) {
  const id = s?.identity ?? "";
  return id ? id[0].toUpperCase() + id.slice(1) : "—";
}
