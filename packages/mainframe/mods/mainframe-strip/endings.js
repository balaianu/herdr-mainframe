// The readout's parting words: whatever is true of the moment, dry and short.
const WHY = {
  back: ["WELCOME BACK", "SIGNAL REACQUIRED", "OPERATOR ON DECK"],
  quiet: ["SHIFT COMPLETE", "ALL HANDS HOME", "STAND DOWN", "GOOD WORK, EVERYONE"],
  peak: ["BURNING BRIGHT", "TOKENS ARE TEMPORARY", "THAT WAS A SPRINT"],
};
const GB = 2 ** 30;

// Every word that fits. `s`: the machine's readings, or null. `c`: { why?, word (the hour's own, or
// null), at (a Date), working, done }. What brought the readout up decides alone when it has a word.
export function endings(s, c) {
  if (c.why === "back" && c.done > 0) return [`${c.done} FINISHED WHILE YOU WERE OUT`];
  if (WHY[c.why]) return WHY[c.why];
  if (c.why === "hour") return [c.word].filter(Boolean);
  const words = [], add = (when, ...said) => { if (when) words.push(...said); };
  const day = c.at.getDay(), hour = c.at.getHours(), date = `${c.at.getMonth() + 1}-${c.at.getDate()}`;
  add(c.word, c.word);
  add(s?.disk >= 95, "DISK WANTS A DIET", "DELETE SOMETHING");
  add(s?.temp >= 85, "RUNNING HOT", "OPEN A WINDOW");
  add(s?.cpu >= 80, "ALL CORES ON DECK");
  add(s?.cpu != null && s.cpu < 5, "BARELY AWAKE", "WAITING FOR ORDERS");
  add(s?.ram >= 85, "CLOSE A TAB OR TEN");
  add(s?.more?.ramTotal - s?.more?.ramUsed > 32 * GB, "ROOM TO THINK");
  add(s?.more?.uptime >= 14 * 86400, "A REBOOT WOULD BE KIND");
  add(c.working === 1, "ONE MIND AT WORK");
  add(c.working > 1, `${c.working} MINDS AT WORK`);
  add(c.done > 0, `${c.done} WAITING FOR A LOOK`);
  add(day === 5 && hour >= 15, "DON'T DEPLOY ON FRIDAY");
  add(day === 1 && hour < 12, "MONDAY DETECTED");
  add(day === 0 || day === 6, "WEEKEND PROTOCOL");
  add(hour >= 6 && hour < 9, "EARLY SIGNAL");
  add(["12-24", "12-25"].includes(date), "SILENT NIGHT, BUSY CORES");
  add(["12-31", "1-1"].includes(date), "NEW YEAR, SAME STACK");
  return words.length ? words : ["NOMINAL", "ALL SYSTEMS BORING", "NOTHING TO REPORT"];
}
