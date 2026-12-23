# `mainframe-database-explorer`

Vendored from upstream Power Tools `packages/database-explorer` at `8af8a82`. Before changing it, read `docs/agents/database-explorer.md` in the reference clone at that commit (`git show 8af8a82:docs/agents/database-explorer.md`): it holds the files, the state and the behavior to preserve. Below is only what differs here.

- Mod, command and key-context names carry `mainframe-`. Shared `database.connection` and `database.shown` keep upstream's names.
- The helper source is `packages/mainframe/helper/database/`. The installer copies no helper; the person builds `herdr-db` (Go 1.26). Settings shows whether it is on `PATH`.
- Family look: the `DATABASE // name` header naming the open connection (masked while names are hidden), 2 px corners.
- Tests: `node --test` in the mod folder, `go test ./...` in the helper.
