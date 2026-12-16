// node --test burn.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const SCRIPT = fileURLToPath(new URL("./burn.mjs", import.meta.url));
const [major, minor] = process.versions.node.split(".").map(Number);
const sqlite = major > 23 || (major === 23 && minor >= 2) || (major === 22 && minor >= 12);

test("counts each reply once, at its own time, and prints numbers alone", { skip: sqlite ? false : "fixture requires node:sqlite" }, async t => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "burn-"));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  const now = Date.now(), ago = minutes => new Date(now - minutes * 60_000).toISOString();
  const line = (id, minutes, output) => JSON.stringify({ type: "assistant", timestamp: ago(minutes),
    message: { id, content: "PRIVATE", usage: { input_tokens: 10, output_tokens: output, cache_read_input_tokens: 100 } } });
  const dir = path.join(home, ".claude/projects/p/session/subagents");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "a.jsonl"), [line("one", 2, 1), line("one", 2, 5), line("old", 45, 1), '{"usage"'].join("\n"));

  const { DatabaseSync } = await import("node:sqlite");
  const data = path.join(home, process.platform === "win32" ? "AppData/Roaming" : ".local/share", "devin/cli");
  fs.mkdirSync(data, { recursive: true });
  const db = new DatabaseSync(path.join(data, "sessions.db"));
  db.exec("CREATE TABLE message_nodes (row_id INTEGER PRIMARY KEY, chat_message TEXT, created_at INTEGER)");
  const reply = (id, minutes) => db.prepare("INSERT INTO message_nodes (chat_message, created_at) VALUES (?, ?)").run(JSON.stringify({ role: "assistant",
    content: "PRIVATE", metadata: { request_id: id, created_at: ago(minutes), metrics: { input_tokens: 1000, output_tokens: 1 } } }), Math.floor(now / 1000));
  reply("new", 10);
  reply("new", 10);
  reply("rewritten", 90);
  db.close();

  const out = execFileSync(process.execPath, [SCRIPT], { encoding: "utf8", env: { ...process.env, HOME: home, USERPROFILE: home, APPDATA: "", XDG_DATA_HOME: "", DEVIN_SESSIONS_DIR: "" } });
  const { buckets } = JSON.parse(out);
  assert.deepEqual(buckets.map((n, i) => [i, n]).filter(([, n]) => n), [[19, 1001], [27, 115]]);
  assert.ok(!out.includes("PRIVATE"));
});
