// The Mainframe chrome, as the pane headers, sidebar and status bar draw it: slanted engraved plate, dim field
// labels, // section heads, square keys, segmented meters. Used by the built-in look; .wsz skins draw their own.

import { div, svg } from "gpui-kit";
import { h_flex } from "gpui-base";

export const HUD = "IBM Plex Mono";
export const DATA = "Iosevka Term SS08";
export const pad = (n) => String(n).padStart(2, "0");
const stop = (_e, cx) => cx.stop_propagation();

// Milled edge: a faint light line on top and a dark one below, so chips read as raised metal.
export const engrave = (el) => el.relative()
  .child(div().absolute().top_0().left_0().right_0().h(1).bg("#ffffff14"))
  .child(div().absolute().bottom_0().left_0().right_0().h(1).bg("#00000055"));

export const field = (t, label) => div().flex_none().font_family(HUD).font_medium().text_size(10).text_color(t.dim).child(label);

export const readout = (t, label, value, color) => h_flex().flex_none().gap(5).items_center()
  .child(field(t, label))
  .child(div().font_family(DATA).text_size(11.5).text_color(color ?? t.foreground).child(value));

// The window's header: the orange index plate with its diagonal cut, then whatever the caller adds.
export const header = (t, label) => h_flex().h(26).w_full().flex_none().pr(4).gap(7).items_center().bg(t.raised)
  .border_b(1).border_color(t.accent)
  .child(engrave(h_flex().h_full().flex_none().px(10).items_center().bg(t.accent).text_color(t.accent_foreground)
    .font_family(HUD).font_semibold().text_size(12).child(label)))
  .child(svg("mods/mainframe-player/chamfer.svg").w(10).h_full().flex_none().ml(-8).text_color(t.accent));

export const section = (t, label, count) => h_flex().h(18).flex_none().gap(6).items_center().font_family(HUD).text_size(10)
  .child(div().w(3).h(10).bg(t.accent))
  .child(div().font_semibold().text_color(t.foreground).child(label))
  .child(div().text_color(t.border).child("//"))
  .child(div().text_color(t.muted).child(count))
  .child(div().flex_1().h(1).bg(t.border));

export const key = (t, id, label, fn, on, name) => {
  const el = div().id(id).h(22).min_w(26).px(6).flex_none().flex().items_center().justify_center()
    .bg(on ? t.selected : t.raised).border_1().border_color(on ? t.accent : t.border)
    .font_family(HUD).font_semibold().text_size(10.5).text_color(on ? t.accent : t.foreground).cursor_pointer()
    .hover((s) => s.bg(t.hover).text_color(t.accent)).on_mouse_down("left", stop).on_click((_e, cx) => fn(cx))
    .role("button").accessibility_label(name ?? label).child(label);
  return engrave(el);
};

// A meter of `n` cells filled up to `frac`; `from` fills outward from a centre (balance).
export const cells = (t, n, frac, color, from) => h_flex().h_full().w_full().gap(1).children(Array.from({ length: n }, (_, i) => {
  const at = (i + 0.5) / n;
  const lit = from == null ? at <= frac : at >= Math.min(from, frac) - 0.5 / n && at <= Math.max(from, frac) + 0.5 / n;
  return div().flex_1().h_full().bg(lit ? color : t.border);
}));

export const chevrons = (t, on) => {
  const el = div().flex_none().w(22).whitespace_nowrap().font_family(HUD).font_semibold().text_size(12);
  return on ? el.text_color(t.working).frames(["›  ", "›› ", "›››", " ››", "  ›", "   "], 160) : el.text_color(t.dim).child("›››");
};

export const lamp = (t, label, color) => h_flex().flex_none().h(18).px(6).gap(5).items_center()
  .border_1().border_color(color).font_family(HUD).font_semibold().text_size(10).text_color(color)
  .child(div().size(6).bg(color)).child(label);

export const stamp = (t) => h_flex().flex_none().gap(8).items_center()
  .child(svg("mods/mainframe-player/barcode.svg").w(30).h(10).text_color(t.ansi2))
  .child(h_flex().gap(4).items_center().child(div().w(3).h(10).bg(t.accent))
    .child(div().font_family(HUD).font_semibold().text_size(10).text_color(t.ansi2).child("MF·2049")));
