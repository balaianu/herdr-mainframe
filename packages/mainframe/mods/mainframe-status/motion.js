// Small one-shot motions the family shares. None of them runs until what it draws has changed.
import { div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { checking, layoutOptions, window } from "herdr";

const NOISE = "ABCDEFHKLNRTXZ0123456789#%=+";

// `text` with the share `p` of it settled from the left. Separators stay, so its shape holds.
export function scrambled(text, p, random = Math.random) {
  const chars = [...text], settled = Math.floor(chars.length * p);
  return chars.map((c, i) => (i < settled || !/[\p{L}\p{N}]/u.test(c) ? c : NOISE[Math.floor(random() * NOISE.length)])).join("");
}

// The text to draw now for `key`: a changed one settles out of noise in about a quarter second.
// The first one is drawn as it is: only a change is news.
export function decode(view, key, text, cx) {
  const all = (view.decodes ??= new Map());
  let now = all.get(key);
  if (!now || now.text !== text) {
    now?.task?.cancel();
    const first = !now;
    now = { text, p: 0, step: 0, task: null };
    all.set(key, now);
    if (!first && text && !checking() && window()?.visible !== false && layoutOptions()?.hud !== "quiet") {
      const started = now;
      now.task = cx.timer.every(35, (cx) => {
        started.p = ++started.step / 7;
        if (started.p >= 1) { started.task.cancel(); started.task = null; }
        cx.notify();
      });
    }
  }
  return now.task ? scrambled(text, now.p) : text;
}

// A figure whose digits roll to their next value, natively. Cells are counted from the right,
// so the units stay the units when a figure grows a digit.
export function roll(id, text, size) {
  const chars = [...text], h = Math.ceil(size * 1.4), w = size * 0.6;
  return h_flex().flex_none().h(h).items_center().children(chars.map((c, i) => {
    const cell = `${id}-${chars.length - i}`;
    if (!/\d/.test(c)) return div().flex_none().child(c);
    return div().id(cell).relative().flex_none().w(w).h(h).overflow_hidden()
      .child(v_flex().id(`${cell}-reel`).absolute().left_0().top(-Number(c) * h).transition("top", { duration: 320, easing: "ease-in-out" })
        .children([..."0123456789"].map((d) => h_flex().h(h).flex_none().items_center().child(d))));
  }));
}
