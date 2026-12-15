# Contributing

Issues and pull requests are welcome. Before investing in a large change,
open an issue first — this is an opinionated personal setup published for
reuse, and fit matters more than feature count.

## Working rules

Read `AGENTS.md` before touching any mod — it documents the invariants
that bite when broken (shared-file copies, canonical edit locations,
namespaces that must never be renamed). Read `PORTING.md` before touching
a forked mod — it says what descends from what and how upstream ports flow.

## Verification — required before any PR

1. `python3 docs/check-shared.py` — all shared copies identical
2. `bash scripts/validate.sh` — JSON validity + the full test battery
3. `herdr-app check <mod folder>` for every touched mod, if you have Herdr

## What belongs here

Mainframe is a curated distribution: the forked mods, the layout, the
theme, the keys. It is not a general powertools extension pack — new
features should fit the existing visual system and the fleet-first
behavioral model. Visual changes should keep the phosphor-on-black
palette in `themes/mainframe.json` rather than hardcoding new colors.
