// Tokens Claude Code and Devin used on this computer, a bucket a minute, for the top strip's graph.
// It reads only the end of what was written lately, and prints numbers alone.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const MINUTES = 30;
const TAIL_BYTES = 8 << 20;
// Devin stores a reply again under new rows, so the newest ones reach further back than their count says.
const DEVIN_ROWS = 5000;

const home = os.homedir();
const now = Date.now();
const since = now - MINUTES * 60_000;
const buckets = new Array(MINUTES).fill(0);
const seen = new Set();
const num = (n) => (Number.isFinite(n) && n > 0 ? n : 0);
function add(id, at, ...kinds) {
  if (!id || seen.has(id) || !(at > since && at <= now)) return;
  seen.add(id);
  buckets[MINUTES - 1 - Math.floor((now - at) / 60_000)] += kinds.reduce((a, n) => a + num(n), 0);
}

function tail(file, size) {
  const length = Math.min(size, TAIL_BYTES);
  const buf = Buffer.alloc(length);
  const fd = fs.openSync(file, "r");
  try { fs.readSync(fd, buf, 0, length, size - length); } finally { fs.closeSync(fd); }
  return buf.toString("utf8");
}

function claude(dir) {
  let entries = [];
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
  for (const e of entries) {
    const file = path.join(dir, e.name);
    if (e.isDirectory()) { claude(file); continue; }
    if (!e.name.endsWith(".jsonl")) continue;
    try {
      const st = fs.statSync(file);
      if (st.mtimeMs <= since) continue;
      // Each reply is written more than once: the last line of an id has its whole count.
      const replies = new Map();
      for (const line of tail(file, st.size).split("\n")) {
        if (!line.includes('"usage"')) continue;
        try {
          const o = JSON.parse(line), u = o.message?.usage;
          if (o.type === "assistant" && u) replies.set(o.message.id, [Date.parse(o.timestamp), u]);
        } catch {}
      }
      for (const [id, [at, u]] of replies) add(id, at, u.input_tokens, u.output_tokens, u.cache_read_input_tokens, u.cache_creation_input_tokens);
    } catch {}
  }
}

async function devin() {
  // The same places collect.mjs looks (devinPaths).
  const data = process.platform === "win32"
    ? process.env.APPDATA || path.join(home, "AppData", "Roaming")
    : process.env.XDG_DATA_HOME || path.join(home, ".local", "share");
  const file = path.join(process.env.DEVIN_SESSIONS_DIR || path.join(data, "devin", "cli"), "sessions.db");
  if (!fs.existsSync(file)) return;
  try {
    process.removeAllListeners("warning");
    const { DatabaseSync } = await import("node:sqlite");
    const db = new DatabaseSync(file, { readOnly: true, timeout: 1000 });
    try {
      const m = (name) => `json_extract(msg, '$.metadata.${name}')`;
      const rows = db.prepare(`SELECT ${m("request_id")} AS id, ${m("created_at")} AS at, ${m("metrics.input_tokens")} AS i,
          ${m("metrics.output_tokens")} AS o, ${m("metrics.cache_read_tokens")} AS r, ${m("metrics.cache_creation_tokens")} AS w
        FROM (SELECT CASE WHEN json_valid(chat_message) THEN chat_message END AS msg FROM message_nodes
          WHERE row_id > (SELECT max(row_id) FROM message_nodes) - ${DEVIN_ROWS})
        WHERE json_extract(msg, '$.role') = 'assistant'`).all();
      for (const r of rows) add(r.id, Date.parse(r.at), r.i, r.o, r.r, r.w);
    } finally { db.close(); }
  } catch {} // No SQLite, a lock or another schema: the graph shows what else there is.
}

claude(path.join(home, ".claude", "projects"));
await devin();
process.stdout.write(JSON.stringify({ at: now, buckets }));
