// The mainframe's own version, as data. Boring on purpose: installed copies
// are not git repos, so nothing can derive this at runtime — the bump ritual
// edits it by hand, and version.test.mjs fails the battery when it diverges
// from the CHANGELOG's newest entry.
// Shared copy: canonical in mainframe-settings, copied to every mod that
// shows it. docs/check-shared.py enforces identity — edit here, copy out.
export const MF_VERSION = "0.5.0";
