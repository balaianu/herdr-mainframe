import { test } from "node:test";
import assert from "node:assert/strict";
import { openedTab, tabsBySpace } from "./new-tab.js";

const space = (id, shown, ...tabs) => ({ id, active: shown !== null, tabs: tabs.map(tab => ({ id: tab, active: tab === shown })) });
const opened = (before, after) => openedTab(before && tabsBySpace(before), after);
const was = [space("s", "a", "a", "b", "c"), space("other", null, "x")];

test("a tab opened beside the shown one is found, once", () => {
  const now = [space("s", "n", "a", "n", "b", "c"), was[1]];
  assert.equal(opened(was, now), "n");
  assert.equal(opened(now, now), null);
});

for (const [name, before, after] of [
  ["the first look at the tabs", null, was],
  ["a tab already last", was, [space("s", "n", "a", "b", "c", "n")]],
  ["a tab opened in the background", was, [space("s", "a", "a", "n", "b", "c")]],
  ["a space just made", was, [...was.map(s => ({ ...s, active: false })), space("new", "n", "n", "m")]],
  ["a machine's tabs coming back", [space("s", null)], [space("s", "a", "a", "b")]],
  ["several tabs restored at once", was, [space("s", "n", "a", "n", "m", "b", "c")]],
  ["a tab moved from another space", was, [space("s", "x", "a", "x", "b", "c"), space("other", null, "y")]],
  ["a closed tab", was, [space("s", "b", "b", "c")]],
]) test(`left in place: ${name}`, () => assert.equal(opened(before, after), null));
