// Checks the watchlist merge: devices may sync in any order, any number of times, and must end up the same.
import assert from 'node:assert/strict';
import { clean, fromList, listOf, mark, merge } from '../src/lib/watchmarks.js';
import { hubOf } from '../src/lib/watchsync.js';

const START = ['NVDA', 'AAPL', 'MSFT'];
const same = (a, b) => assert.deepEqual(listOf(a), listOf(b));

// First pairing: nothing the owner added is lost, and an untouched starter list does not bring back what was removed.
const pc = fromList(['TSLA', 'NVDA'], START), phone = fromList(START, START), tablet = fromList(['PLTR', 'AAPL'], START);
assert.deepEqual(listOf(merge(pc, phone)), ['TSLA', 'NVDA']);
assert.deepEqual(new Set(listOf(merge(pc, tablet))), new Set(['TSLA', 'NVDA', 'PLTR', 'AAPL']));
same(merge(pc, tablet), merge(tablet, pc));
assert.deepEqual(listOf(fromList([], START)), []);

// A later removal beats an earlier add; undo returns to the old place; adding again goes to the end.
let a = fromList(START, START);
a = mark(a, 'NVDA', false, { now: 100 });
assert.deepEqual(listOf(merge(a, fromList(START, START))), ['AAPL', 'MSFT']);
assert.deepEqual(listOf(mark(a, 'NVDA', true, { now: 200 })), START);
assert.deepEqual(listOf(mark(a, 'NVDA', true, { now: 200, last: true })), ['AAPL', 'MSFT', 'NVDA']);
// A clock that runs ahead on one device cannot freeze a symbol on the others.
const ahead = mark(a, 'AAPL', true, { now: 9e15 });
assert.ok(!listOf(merge(ahead, mark(ahead, 'AAPL', false, { now: 300 }))).includes('AAPL'));

// Random changes on three devices, synced through a hub in random order.
let seed = 7;
const rnd = (n) => (seed = (seed * 48271) % 2147483647) % n;
for (let round = 0; round < 300; round++) {
  const d = [pc, phone, tablet];
  let hub = {}, now = 1000;
  for (let i = 0; i < 40; i++) {
    const k = rnd(3);
    if (rnd(3)) d[k] = mark(d[k], ['NVDA', 'TSLA', 'AMD', 'PLTR', 'V'][rnd(5)], rnd(2) === 1, { now: (now += rnd(3)), last: rnd(2) === 1 });
    else d[k] = merge(d[k], (hub = merge(hub, d[k])));
  }
  for (const k of [0, 1, 2, 0, 1]) d[k] = merge(d[k], (hub = merge(hub, d[k])));
  same(d[0], d[1]); same(d[1], d[2]); same(d[2], hub);
  assert.equal(merge(hub, d[0]), hub, 'nothing new must return the same object');
}

// Storage and the network are not trusted.
assert.deepEqual(clean({ NVDA: { on: true, at: 1, n: 0, x: 1 }, nvda: { on: true, at: 1, n: 0 }, AMD: { on: 1, at: 1, n: 0 }, V: { on: true, at: -1, n: 0 }, T: null }), { NVDA: { on: true, at: 1, n: 0 } });
for (const bad of [null, 'x', [], 3]) assert.deepEqual(clean(bad), {});

// Only the owner's own computer can be paired.
assert.equal(hubOf('http://127.0.0.1:4790/'), 'http://127.0.0.1:4790');
assert.equal(hubOf('https://a.test/x/#sync=https%3A%2F%2Fhub.tail1.ts.net'), 'https://hub.tail1.ts.net');
for (const bad of ['', 'http://hub.tail1.ts.net', 'https://evil.com', 'https://evil.com/.ts.net', 'https://ts.net.evil.com', 'https://x@hub.ts.net', 'http://192.168.0.1:80', 'javascript:1', '#sync=%', null]) assert.equal(hubOf(bad), null, String(bad));
console.log('watchlist: ok');
