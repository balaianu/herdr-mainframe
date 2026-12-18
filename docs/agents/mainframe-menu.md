# mainframe-menu

Context menus for the Mainframe layout — original work, born in mainframe. Herdr's menu items, opened as a popup with props `{ tab: "pane" | "tab" | "space" | "global", target }`. Arrow keys move, Enter runs, Esc closes. An item is `[label, command, args]`; a command `worktree` opens the worktree dialog instead. Honors Hide Names (made-up names while `names.hidden` is set).

No upstream source and no independent state — a presentation mod. Behavior to preserve: keyboard-first navigation and the worktree special case.
