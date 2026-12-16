// The agent state glyphs: one shape per state, so no state rests on color alone.
import { div, svg } from "gpui-kit";
import { h_flex } from "gpui-base";
import { shared } from "herdr";

export const GLYPHS = "mainframe-glyphs.enabled";
export const glyphsOn = () => shared(GLYPHS) !== false;
const BARS = [700, 950, 820];
// Every mod's copy draws the one mod's files.
const ART = "mods/mainframe-mark-agents-unread";

// A state change is drawn as three columns moving from one shape to the next.
export function changed(view, key, state, cx) {
  const was = (view.glyphWas ??= new Map()).get(key);
  view.glyphWas.set(key, state);
  const changes = (view.glyphChanges ??= new Map());
  if (was !== undefined && was !== state && glyphsOn()) {
    changes.get(key)?.task.cancel();
    const change = { from: was, p: 0 };
    change.task = cx.timer.every(16, (cx) => {
      change.p += 0.045;
      if (change.p >= 1) { change.task.cancel(); changes.delete(key); }
      cx.notify();
    });
    changes.set(key, change);
  }
  return changes.get(key);
}

// Each state as three [x, width, height, color] columns standing on the floor.
function columns(t, state) {
  if (state === "working") return BARS.map((_, i) => [i * 4.5, 3, [6, 11, 8][i], t.working]);
  if (state === "idle") return [[1, 4, 2, t.muted], [6, 2.5, 2, t.muted], [8.5, 2.5, 2, t.muted]];
  return BARS.map((_, i) => [i * 4, 4, 12, state === "blocked" ? t.blocked : t.done]);
}

function blend(a, b, k) {
  const part = (hex, i) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  return "#" + [0, 1, 2].map((i) => Math.round(part(a, i) + (part(b, i) - part(a, i)) * k).toString(16).padStart(2, "0")).join("");
}

function morph(t, state, change, ink) {
  const k = 1 - (1 - Math.min(1, change.p)) ** 3;
  // The new shape fades in over the last of the move, as the columns fade out.
  const landed = Math.max(0, (k - 0.65) / 0.35);
  const to = columns(t, state);
  const moving = columns(t, change.from).map((from, i) => {
    const [x, w, h] = [0, 1, 2].map((n) => from[n] + (to[i][n] - from[n]) * k);
    return div().absolute().left(x).top(12 - h).w(w).h(h).bg(ink ?? blend(from[3], to[i][3], k));
  });
  return div().relative().size(12).flex_none()
    .child(div().absolute().inset_0().opacity(1 - landed).children(moving))
    .child(div().absolute().inset_0().opacity(landed).child(agentGlyph(t, state, { ink })));
}

export function agentGlyph(t, state, { ink, change } = {}) {
  if (change) return morph(t, state, change, ink);
  const box = div().relative().size(12).flex_none();
  const px = (x, y, w, h, color) => div().absolute().left(x).top(y).w(w).h(h).bg(color);
  if (state === "working") {
    return box.child(h_flex().h(12).items_end().gap(1.5)
      .children(BARS.map((period) => div().w(3).h(6).bg(ink ?? t.working).loop("height", { from: 3, to: 12, period }))));
  }
  if (state === "blocked") {
    return box.child(div().absolute().inset_0().bg(ink ?? t.blocked)
      .child(px(5, 2, 2, 5, t.chrome)).child(px(5, 8.5, 2, 2, t.chrome))
      .loop("opacity", { from: 0.5, to: 1, period: 1400 }));
  }
  if (state === "done" || state === "unread") {
    const unread = state === "unread";
    const stamp = div().absolute().inset_0().overflow_hidden()
      .child(svg(`${ART}/${unread ? "stamp-unread" : "stamp"}.svg`).size(12).text_color(ink ?? t.done))
      // A glint: it spends most of its round trip outside the stamp, so it passes now and then.
      .child(px(-30, 0, 2, 12, "#ffffff80").loop("left", { from: -30, to: 40, period: 4600 }));
    return box.child(stamp)
      .when(unread, (el) => el.child(px(8, 0, 4, 4, ink ?? t.accent).loop("opacity", { from: 0.45, to: 1, period: 1800 })));
  }
  // A resting cursor, breathing slowly.
  if (state === "idle") {
    const color = ink ?? t.muted;
    return box.child(px(1, 9, 4, 2, color).loop("opacity", { from: 0.45, to: 1, period: 3200 }))
      .child(px(6, 9, 5, 2, color + "99"));
  }
  return box;
}
