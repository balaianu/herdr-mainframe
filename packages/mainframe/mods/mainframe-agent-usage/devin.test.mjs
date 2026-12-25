// node --test devin.test.mjs
// Devin CLI sessions (sessions.db) and saved account status.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { limitBlock, widgetRows } from './limits.js';

const [DATA, CACHE] = process.platform === 'win32' ? ['AppData/Roaming', 'AppData/Local'] : ['.local/share', '.cache'];
const SCRIPT = fileURLToPath(new URL('./collect.mjs', import.meta.url));
const NOW = Date.parse('2026-11-24T10:30:00Z');
const H = 3_600_000, DAY = 24 * H;
const PREFS = { hidden: {}, links: {} };

const [major, minor] = process.versions.node.split('.').map(Number);
const sqlite = major > 23 || (major === 23 && minor >= 2) || (major === 22 && minor >= 12);
const needsSqlite = { skip: sqlite ? false : 'fixture requires node:sqlite' };

function homeOf(t) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'usage-devin-'));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  return home;
}

function run(home, now = NOW, extra = [], env = {}) {
  return JSON.parse(execFileSync(process.execPath, [SCRIPT, '--home', home, '--now', String(now), '--no-devcontainers', ...extra], {
    encoding: 'utf8', timeout: 19_000, env: { ...process.env, HERDR_USAGE_SQLITE: '', TZ: 'Europe/Rome', ...env },
  }));
}

async function openDb(home) {
  const { DatabaseSync } = await import('node:sqlite');
  const dir = path.join(home, DATA, 'devin/cli');
  fs.mkdirSync(dir, { recursive: true });
  const db = new DatabaseSync(path.join(dir, 'sessions.db'));
  db.exec(`CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, working_directory TEXT NOT NULL, title TEXT);
    CREATE TABLE IF NOT EXISTS message_nodes (row_id INTEGER PRIMARY KEY AUTOINCREMENT, session_id TEXT NOT NULL, node_id INTEGER NOT NULL,
      chat_message TEXT NOT NULL, created_at INTEGER NOT NULL, UNIQUE(session_id, node_id))`);
  return db;
}

const uuid = n => `${String(n).padStart(8, '0')}-0000-4000-8000-000000000000`;
let node = 0;
function reply(db, sid, request, at, [input, output, read, write], stored = at) {
  const message = { role: 'assistant', content: 'PRIVATE TEXT', metadata: { request_id: uuid(request), created_at: new Date(at).toISOString(),
    generation_model: 'swe-2-1-high', metrics: { input_tokens: input, output_tokens: output, cache_read_tokens: read, cache_creation_tokens: write } } };
  db.prepare('INSERT INTO message_nodes (session_id, node_id, chat_message, created_at) VALUES (?, ?, ?, ?)')
    .run(sid, ++node, JSON.stringify(message), Math.floor(stored / 1000));
}

const total = doc => doc.rows.reduce((a, r) => ({ n: a.n + r.n, in: a.in + r.in, out: a.out + r.out, cr: a.cr + r.cr, cw: a.cw + r.cw }), { n: 0, in: 0, out: 0, cr: 0, cw: 0 });

// Protobuf, as Devin writes it: a zero is left out.
function varint(n) {
  const out = [];
  for (let v = BigInt(n); ; v >>= 7n) {
    if (v < 128n) return Buffer.from([...out, Number(v)]);
    out.push(Number(v & 127n) | 128);
  }
}
const int = (field, n) => Buffer.concat([varint(field << 3), varint(n)]);
const bytes = (field, b) => Buffer.concat([varint(field << 3 | 2), varint(b.length), Buffer.from(b)]);
function status(home, name, at, plan, extra = {}) {
  const dir = path.join(home, CACHE, 'devin/cli');
  fs.mkdirSync(dir, { recursive: true });
  const payload = Buffer.concat([bytes(1, 'owner@example.com'), bytes(13, Buffer.concat(plan))]).toString('base64');
  fs.writeFileSync(path.join(dir, `user_status.${name}.bin`), JSON.stringify({ version: 1, fetched_at_secs: at / 1000, payload, ...extra }));
}
const at = NOW - H;
const dayEnd = (NOW + 9 * H) / 1000, weekEnd = (NOW + 3 * DAY) / 1000;

test('a reply stored again counts once, on the day it ran', needsSqlite, async t => {
  const home = homeOf(t), db = await openDb(home);
  db.prepare('INSERT INTO sessions VALUES (?, ?, ?)').run('one', '/work/app', 'A task');
  const ran = NOW - 3 * DAY;
  reply(db, 'one', 1, ran, [100, 10, 1000, 5]);
  reply(db, 'one', 1, ran, [100, 10, 1000, 5], NOW);
  reply(db, 'one', 2, NOW - H, [200, 20, 2000, 0]);
  db.prepare('INSERT INTO message_nodes (session_id, node_id, chat_message, created_at) VALUES (?, ?, ?, ?)').run('one', ++node, '{broken', 1);

  const first = run(home);
  assert.deepEqual(total(first), { n: 2, in: 300, out: 30, cr: 3000, cw: 5 });
  assert.deepEqual(first.rows.map(r => r.d).sort(), ['2026-11-21', '2026-11-24']);
  assert.deepEqual([first.top[0].title, first.top[0].project, first.top[0].tok, first.top[0].cost], ['A task', '/work/app', 3335, null]);
  assert.ok(!JSON.stringify(first).includes('PRIVATE'));

  reply(db, 'one', 1, ran, [100, 10, 1000, 5], NOW);
  reply(db, 'one', 3, NOW - H / 2, [1, 1, 1, 1]);
  db.close();
  assert.deepEqual(total(run(home)), { n: 3, in: 301, out: 31, cr: 3001, cw: 6 });
});

test('closed days outlive their rows and are not counted again', needsSqlite, async t => {
  const home = homeOf(t), db = await openDb(home);
  db.prepare('INSERT INTO sessions VALUES (?, ?, ?)').run('one', '/work/app', 'A task');
  reply(db, 'one', 1, NOW - 2 * DAY, [100, 10, 1000, 5]);
  reply(db, 'one', 2, NOW, [7, 0, 0, 0]);
  const before = run(home);
  const later = NOW + 12 * DAY;
  const closed = run(home, later);
  assert.deepEqual(total(closed), total(before));
  assert.deepEqual(closed.punch.map(p => [p.dow, p.h, p.n]), before.punch.map(p => [p.dow, p.h, p.n]));

  reply(db, 'one', 1, NOW - 2 * DAY, [100, 10, 1000, 5], later);
  assert.deepEqual(total(run(home, later)), total(before));
  db.exec('DELETE FROM message_nodes; DELETE FROM sessions');
  const gone = run(home, later);
  assert.deepEqual(total(gone), total(before));
  assert.ok(gone.rows.every(r => r.project === '/work/app'));

  // A new database starts its row ids again.
  db.exec("DELETE FROM sqlite_sequence");
  db.prepare('INSERT INTO sessions VALUES (?, ?, ?)').run('two', '/work/app', 'Next');
  reply(db, 'two', 9, later, [1, 0, 0, 0]);
  db.close();
  assert.equal(total(run(home, later)).n, 3);
  assert.deepEqual(run(home, later, ['--no-devin']).rows, []);
});

test('the newest saved status gives the day and the week, and nothing about the account', t => {
  const home = homeOf(t);
  status(home, 'aa', at - DAY, [int(14, 5), int(15, 5), int(17, dayEnd - 86400), int(18, weekEnd)]);
  status(home, 'bb', at, [int(8, 2n ** 64n - 1n), int(14, 60), int(15, 75), int(17, dayEnd), int(18, weekEnd)]);
  for (const extra of [['--limits'], []]) {
    const doc = run(home, NOW, extra), { devin } = doc.limits;
    assert.equal(devin.at, at);
    assert.deepEqual(devin.fiveHour, { pct: 40, resets: dayEnd * 1000, windowMs: DAY });
    assert.deepEqual([devin.week.pct, devin.week.resets], [25, weekEnd * 1000]);
    assert.ok(!JSON.stringify(doc).includes('example.com'));
  }
  assert.equal(run(home, NOW, ['--limits', '--no-devin']).limits.devin, null);
});

for (const [name, plan, extra, expected] of [
  ['a used-up day is left out of the file', [int(15, 40), int(17, dayEnd), int(18, weekEnd)], {}, [100, 60]],
  ['both figures missing', [int(17, dayEnd), int(18, weekEnd)], {}, null],
  ['figures that are no percentages', [int(14, 5000), int(15, 101), int(17, dayEnd), int(18, weekEnd)], {}, null],
  ['resets outside their windows', [int(14, 50), int(15, 50), int(17, weekEnd), int(18, at / 1000 - 1)], {}, null],
  ['text in place of a figure', [bytes(14, 'x'), bytes(15, 'x'), int(17, dayEnd), int(18, weekEnd)], {}, null],
  ['another version', [int(14, 50), int(15, 50), int(17, dayEnd), int(18, weekEnd)], { version: 2 }, null],
  ['a cut payload', [], { payload: 'ahA=' }, null],
]) test(`saved status: ${name}`, t => {
  const home = homeOf(t);
  status(home, 'aa', at, plan, extra);
  const { devin } = run(home, NOW, ['--limits']).limits;
  assert.deepEqual(devin && [devin.fiveHour.pct, devin.week.pct], expected);
});

test('the sidebar names the day and paces it by the clock', () => {
  const devin = { at: NOW, pct: 10, resets: NOW + 3 * DAY, samples: [], fiveHour: { pct: 60, resets: NOW + 12 * H, windowMs: DAY } };
  const [row] = widgetRows(null, null, NOW, null, null, [], PREFS, [], null, devin);
  assert.deepEqual([row.agent, row.label, row.pct, row.even], ['devin', 'Devin day', 60, 50]);
  assert.equal(limitBlock(60, NOW + 12 * H, DAY, NOW).pace.projected, 120);
  const [old] = widgetRows(null, null, NOW + 13 * H, null, null, [], PREFS, [], null, devin);
  assert.deepEqual([old.label, old.old], ['Devin', true]);
});

test('a poll that still has the last saved status never replaces a newer one', async () => {
  const { view } = await import(new URL('../../../../docs/tests/mod-view.mjs', import.meta.url));
  const mod = view(new URL('./glance.js', import.meta.url));
  const newer = { at: NOW, pct: 30 }, older = { at: NOW - H, pct: 10 };
  for (const reading of [older, newer, older, null]) mod.acceptDevin(reading);
  assert.equal(mod.devin, newer);
});

test('counts saved before subagents were told apart stay until a whole new scan succeeds', needsSqlite, async t => {
  const home = homeOf(t), db = await openDb(home);
  db.prepare('INSERT INTO sessions VALUES (?, ?, ?)').run('one', '/work/app', 'A task');
  reply(db, 'one', 1, NOW, [100, 0, 0, 0]);
  db.close();
  const file = path.join(home, '.local/state/herdr-usage/devin.json');
  run(home);
  const { subagents, ...old } = JSON.parse(fs.readFileSync(file, 'utf8'));
  fs.writeFileSync(file, JSON.stringify(old));
  const failed = run(home, NOW, [], { HERDR_USAGE_SQLITE: 'none' });
  assert.equal(total(failed).in, 100);
  assert.ok(failed.took.sources.find(s => s.agent === 'devin').error);
  assert.equal(total(run(home)).in, 100);
  assert.equal(JSON.parse(fs.readFileSync(file, 'utf8')).subagents, true);
});

test('subagents are told apart, also in trees Devin no longer lists', needsSqlite, async t => {
  const home = homeOf(t), db = await openDb(home);
  db.exec(`ALTER TABLE message_nodes ADD COLUMN parent_node_id INTEGER; ALTER TABLE sessions ADD COLUMN main_chain_id INTEGER;
    CREATE TABLE subagent_heads (session_id TEXT, agent_id TEXT, chain_node_id INTEGER)`);
  const tree = (prompt, request, tokens, when = NOW) => {
    const root = ++node;
    db.prepare('INSERT INTO message_nodes (session_id, node_id, chat_message, created_at) VALUES (?, ?, ?, 1)').run('one', root, JSON.stringify({ role: 'system', content: prompt }));
    reply(db, 'one', request, when, [tokens, 0, 0, 0]);
    db.prepare('UPDATE message_nodes SET parent_node_id = ? WHERE node_id = ?').run(root, node);
    return node;
  };
  const main = tree('You are Devin', 1, 600);
  db.prepare('INSERT INTO sessions VALUES (?, ?, ?, ?)').run('one', '/work/app', 'A task', main);
  tree('You are Devin', 2, 100);
  tree('You are a worker', 3, 200, NOW - 20 * DAY);
  db.prepare('INSERT INTO subagent_heads VALUES (?, ?, ?)').run('one', 'a', tree('You are a worker', 4, 100));
  const first = run(home);
  const subs = doc => doc.rows.filter(r => r.sub).reduce((a, r) => a + r.in, 0);
  assert.deepEqual([subs(first), total(first).in, first.top[0].sub], [300, 1000, 0.3]);

  // A head on a main conversation must not turn every main conversation into a subagent's.
  db.prepare('INSERT INTO subagent_heads VALUES (?, ?, ?)').run('one', 'b', main);
  tree('You are Devin', 5, 10);
  tree('You are a worker', 6, 20);
  db.close();
  const next = run(home);
  assert.deepEqual([subs(next), total(next).in], [320, 1030]);
});

test('the online check runs only when asked, never through the daemon, and needs a status saved by it', t => {
  const home = homeOf(t), log = path.join(home, 'called'), fake = path.join(home, 'fake-devin.mjs');
  fs.writeFileSync(fake, `import fs from 'node:fs';
fs.writeFileSync(${JSON.stringify(log)}, JSON.stringify(process.argv.slice(2)));
if (process.env.FRESH) fs.copyFileSync(process.env.FRESH, ${JSON.stringify(path.join(home, CACHE, 'devin/cli/user_status.aa.bin'))});
console.log('[]');`);
  const plan = [int(14, 60), int(15, 75), int(17, dayEnd), int(18, weekEnd)];
  status(home, 'aa', NOW, plan);
  const fresh = path.join(home, 'fresh');
  fs.renameSync(path.join(home, CACHE, 'devin/cli/user_status.aa.bin'), fresh);
  status(home, 'aa', at, plan);
  const env = { HERDR_USAGE_DEVIN: JSON.stringify([process.execPath, fake]) };
  run(home, NOW, ['--limits'], env);
  run(home, NOW, ['--limits', '--devin-quota-network', '--no-devin'], env);
  assert.ok(!fs.existsSync(log));
  const offline = run(home, NOW, ['--limits', '--devin-quota-network'], env).limits;
  assert.deepEqual(JSON.parse(fs.readFileSync(log, 'utf8')).slice(-2), ['--process-model', 'in-process']);
  assert.deepEqual([offline.devin.at, offline.devinOnline], [at, undefined]);
  const checked = run(home, NOW, ['--limits', '--devin-quota-network'], { ...env, FRESH: fresh }).limits;
  assert.deepEqual([checked.devin.at, checked.devinOnline], [NOW, { at: NOW }]);
});
