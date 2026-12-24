// The session as a tape: how many agents worked, and whether one waited, over time.
const KEEP_MS = 12 * 3600_000;

// The log with the agents' state now added, when it differs from the last one kept.
export function logged(log, list, at) {
  const count = (status) => list.filter((a) => a.status === status).length;
  const next = { at, work: count("working"), wait: count("blocked") }, last = log.at(-1);
  if (last && last.work === next.work && last.wait === next.wait) return log;
  return [...log.filter((e, i) => (log[i + 1]?.at ?? at) > at - KEEP_MS), next];
}

// `n` equal stretches from the log's start to `now`, each with the most that was going on in it.
export function stretches(log, now, n) {
  if (!log.length) return [];
  const from = log[0].at, step = Math.max(1, (now - from) / n);
  return Array.from({ length: n }, (_, i) => {
    const start = from + i * step, end = start + step;
    const during = log.filter((e, k) => e.at < end && (log[k + 1]?.at ?? now) > start);
    return { work: Math.max(0, ...during.map((e) => e.work)), wait: Math.max(0, ...during.map((e) => e.wait)) };
  });
}
