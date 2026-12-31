// Finds the tab a person just opened, whichever way they did it: Herdr puts it beside the shown one.

export const tabsBySpace = spaces => new Map(spaces.map(s => [s.id, new Set((s.tabs ?? []).map(tab => tab.id))]));

/**
 * The id of the one new, shown tab of a space that was already there, when it is not the last; else null.
 * A new or reconnected space, a tab opened in the background and one moved here from another space are left alone.
 */
export function openedTab(before, spaces) {
  const space = spaces.find(s => s.active), known = before?.get(space?.id);
  if (!known?.size) return null;
  const fresh = space.tabs.filter(tab => !known.has(tab.id));
  if (fresh.length !== 1 || !fresh[0].active || fresh[0] === space.tabs.at(-1)) return null;
  for (const ids of before.values()) if (ids.has(fresh[0].id)) return null;
  return fresh[0].id;
}
