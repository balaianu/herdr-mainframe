# mainframe-hide-names

Stealth mode for shared screens: hides the real folder, space, machine and agent names behind made-up ones everywhere the family draws them. Light fork of upstream `packages/hide-names` (upstream note: `docs/agents/hide-names.md`) — visual delta only, the shared-key model is upstream's.

The family nests three more mods from this one — `mainframe-side-names`, `mainframe-tabs-names`, `mainframe-toast-names` — each covering its own surface. The shared keys `names.hidden` / `names.boot` are inherited exceptions: never rename them (see the repo AGENTS.md).
