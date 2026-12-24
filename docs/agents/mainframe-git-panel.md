# mainframe-git-panel

The Git panel, in the place of Herdr's `changes` — medium fork of upstream `packages/git-panel` (upstream note: `docs/agents/git-panel.md`). The fork's delta is visual (mainframe chrome and phosphor tokens) plus family wiring: diff panes open in `mainframe-git-diff` and file paths in the editor integration constants point at the mainframe family. Behavior — staging, history, commit writers detection — is upstream's; see the upstream note.

Ported to upstream `8af8a82`: GitLab merge requests, pipelines and releases (needs the `glab` CLI, as GitHub needs `gh`), fork repositories, blocked branch deletion actions, and Cmd+Enter bound inside the message field. The upstream note at that commit describes them.

After a commit made from the panel, the new hash is struck into the header for about five seconds. `strike()` waits until Git reports a new `oid`, and drops the stamp if the panel has moved to another repository.
