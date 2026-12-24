// Now and then an empty list has a word to add. What it says of itself always stays in front.
const ODDS = 50;
const WORDS = ["NO SIGNAL // ENJOY IT", "ALL BANDS QUIET", "NOTHING ON THE WIRE", "THE VOID SAYS HI"];

// `text`, with the word or without, the same for as long as this empty state shows. Call it with
// null while there is something to list, so that the next empty state draws again.
export function quip(view, key, text, random = Math.random) {
  const all = (view.quips ??= new Map());
  if (!text) { all.delete(key); return text; }
  if (!all.has(key)) all.set(key, random() * ODDS < 1 ? WORDS[Math.floor(random() * WORDS.length)] : null);
  const word = all.get(key);
  return word ? `${text} · ${word}` : text;
}
