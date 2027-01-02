// The watchlist as one mark per symbol, so that two devices can be merged in any order without losing a change:
// { NVDA: { on: true, at: 1767312000000, n: 3 } }  on = in the list, at = when it was last changed, n = its place.
// The switchboard keeps the same rules (watchlist.mjs there); change both together.
export const SYM = /^[A-Z][A-Z.]{0,7}$/;
const MAX = 1000;

/** Keep only well-formed marks: this reads storage and the network. */
export function clean(marks) {
  const out = {};
  if (!marks || typeof marks !== 'object' || Array.isArray(marks)) return out;
  for (const [sym, m] of Object.entries(marks).slice(0, MAX)) {
    if (SYM.test(sym) && typeof m?.on === 'boolean' && Number.isFinite(m.at) && m.at >= 0 && Number.isFinite(m.n)) out[sym] = { on: m.on, at: m.at, n: m.n };
  }
  return out;
}

/** The later change wins. At the same moment, keeping a symbol wins over removing it. */
const newer = (a, b) => !b || (a.at - b.at || a.on - b.on || b.n - a.n) > 0;

/** Returns `a` itself when `b` adds nothing, so callers can tell whether anything changed. */
export function merge(a, b) {
  const news = Object.entries(b).filter(([sym, m]) => newer(m, a[sym]));
  return news.length ? { ...a, ...Object.fromEntries(news) } : a;
}

export const listOf = (marks) =>
  Object.keys(marks).filter((s) => marks[s].on).sort((x, y) => marks[x].n - marks[y].n || (x < y ? -1 : 1));

/** Change one symbol: `last` puts it at the end, otherwise it keeps its place. The time always moves forward, even when another device's clock runs ahead. */
export function mark(marks, sym, on, { last = false, now = Date.now() } = {}) {
  const old = marks[sym];
  const n = old && !last ? old.n : Math.max(-1, ...Object.values(marks).map((m) => m.n)) + 1;
  return { ...marks, [sym]: { on, at: Math.max(now, (old?.at ?? 0) + 1), n } };
}

/** Lists saved before V7.10 have no times. An untouched starter list gives way to any real one. */
export function fromList(list, starter) {
  const touched = list.join() !== starter.join();
  const out = Object.fromEntries(list.map((sym, n) => [sym, { on: true, at: touched ? 1 : 0, n }]));
  if (touched) starter.forEach((sym, n) => { out[sym] ??= { on: false, at: 1, n }; });
  return out;
}
