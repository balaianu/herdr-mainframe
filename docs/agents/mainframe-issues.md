# `mainframe-issues`

Vendored from upstream Power Tools `packages/issues` at `6ab0184`. Before changing it, read `docs/agents/issues.md` in the reference clone at that commit (`git show 6ab0184:docs/agents/issues.md`): it holds the files, the state and the behavior to preserve. Below is only what differs here.

- Mod, command and key-context names, and the menu's request channel (`mainframe-issues.request`), carry `mainframe-`. The block id (`issues`) and the `issues` feature key are upstream's.
- Family look: the `ISSUES // NN` header with the repository after it, 2 px corners, issue numbers in IBM Plex Mono.
- `motion.js` (rolls the issue count) and `quip.js` (canonical here: one empty list in 50 adds a few words after its message, never in place of it) are check-shared copies.
- Tests: `node --test packages/mainframe/mods/mainframe-issues/*.test.mjs`, stand-ins in `docs/tests/issues-host.mjs`.
