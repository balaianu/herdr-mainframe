// The liner notes: a click on a player's barcode types a line about what plays into its footer.
import { div } from "gpui-kit";
import { h_flex } from "gpui-base";

const HOLD_MS = 5000;
const DAY = 86400;
const two = (n) => String(n).padStart(2, "0");
const span = (s) => { const n = Math.max(0, Math.floor(s)), h = Math.floor(n / 3600); return `${h ? `${h}:${two(Math.floor(n / 60) % 60)}` : Math.floor(n / 60)}:${two(n % 60)}`; };

// `p`: { loaded, playing, time, length (seconds; none for a stream), volume, repeat?, more? (queued after this) }.
export function notes(p, now) {
  if (!p.loaded) return { facts: "NO SIGNAL", words: ["SILENCE IS A TRACK", "PICK SOMETHING", "DEAD AIR"] };
  // Some players report a stream's length as an absurdly large one.
  const ends = p.length > 0 && p.length < DAY, left = ends ? Math.max(0, p.length - Math.max(0, p.time)) : null;
  const more = p.more > 0 ? ` · ${p.more} TO GO` : "", hour = now.getHours();
  if (!p.playing) return { facts: `HELD AT ${span(p.time)}${ends ? ` · ${span(left)} LEFT` : ""}${more}`, words: ["HOLDING THE NOTE", "MID-BREATH", "STILL HERE"] };
  const words = [], add = (when, ...said) => { if (when) words.push(...said); };
  add(ends && left < 20, "LAST BARS");
  add(ends && p.length >= 1200, "SETTLE IN", "THE LONG CUT");
  add(ends && p.length < 120, "BLINK AND GONE");
  add(!ends, "NO END IN SIGHT");
  add(p.volume >= 95, "NEIGHBOURS APPROVE");
  add(p.volume > 0 && p.volume <= 15, "BARELY A WHISPER");
  add(p.repeat, "ONCE MORE");
  add(p.more >= 20, "DEEP QUEUE");
  add(hour < 5 || hour >= 23, "NIGHT FREQUENCY", "AFTER HOURS");
  const end = new Date(now.getTime() + (left ?? 0) * 1000);
  return { facts: ends ? `${span(left)} LEFT · ENDS ${two(end.getHours())}:${two(end.getMinutes())}${more}` : `ON AIR ${span(p.time)}${more}`,
    words: words.length ? words : ["CLEAN SIGNAL", "GOOD TASTE", "IN THE POCKET"] };
}

// Types the line for `p` into the view's footer; it clears itself.
export function play(view, p, cx) {
  view.liner?.typing.cancel();
  view.liner?.end.cancel();
  const { facts, words } = notes(p, new Date()), fresh = words.filter((word) => word !== view.linerWord);
  const from = fresh.length ? fresh : words;
  view.linerWord = from[Math.floor(Math.random() * from.length)];
  const mine = (view.liner = { line: `${facts} // ${view.linerWord}`, shown: 0 });
  mine.typing = cx.timer.every(28, (cx) => {
    mine.shown += 2;
    if (mine.shown >= mine.line.length) mine.typing.cancel();
    cx.notify();
  });
  mine.end = cx.timer.after(HOLD_MS, (cx) => { if (view.liner === mine) view.liner = null; cx.notify(); });
  cx.notify();
}

// The footer's words while a line is up, else null.
export const liner = (view, t) => (view.liner ? h_flex().flex_1().min_w(0).overflow_hidden().items_center()
  .font_family("IBM Plex Mono").font_medium().text_size(10).text_color(t.ansi2)
  .child(div().flex_none().child(view.liner.line.slice(0, view.liner.shown)))
  .child(div().flex_none().w(6).h(10).ml(2).bg(t.accent)) : null);
