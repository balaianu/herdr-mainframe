// The agent state glyphs: one shape per state, so no state rests on color alone.
import { div, svg } from "gpui-kit";
import { h_flex } from "gpui-base";
import { shared } from "herdr";

export const GLYPHS = "mainframe-glyphs.enabled";
export const glyphsOn = () => shared(GLYPHS) !== false;
// A finish blinks this long; its caller draws again when it is over.
export const FRESH_MS = 2500;

const BARS = [700, 950, 820];
// Every mod's copy draws the one mod's files.
const ART = "mods/mainframe-mark-agents-unread";

export function agentGlyph(t, state, { ink, fresh } = {}) {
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
    return box.child(fresh ? stamp.loop("opacity", { from: 0.15, to: 1, period: 500 }) : stamp)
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
