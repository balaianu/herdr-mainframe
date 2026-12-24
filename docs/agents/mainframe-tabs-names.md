# mainframe-tabs-names

Hide-Names coverage for the tab bar — light fork, nested from upstream `packages/hide-names`. Visual delta, plus the editor/git toggle commands carried here. See `mainframe-hide-names` for the family picture.

`panels.js` defines the right-panel buttons in toolbar order (upstream `484187f`): a button shows only when the layout has a panel of that id running that mod. `ctrl-cmd-d` toggles the Databases panel, and does nothing while the layout has none.

When an agent starts to wait, `signal()` sends one pulse along the row to its tab, just after its row in the sidebar lights. Only for a tab of the shown space, and not for the focused pane.
