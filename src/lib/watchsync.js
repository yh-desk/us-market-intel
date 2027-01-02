// Keeps the watchlist the same on the owner's own devices, through the switchboard program on their computer.
// Off until this device is paired: visitors never send their list anywhere, and this public repo holds no address.
import { useCallback, useEffect, useRef, useState } from 'react';
import { clean, merge } from './watchmarks.js';

const KEY = 'umi:sync';
const EVERY = 30_000;
// Only the owner's own computer: this machine, or its private Tailscale address.
const HUB = /^(http:\/\/127\.0\.0\.1:\d{2,5}|https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+\.ts\.net)$/;

/** Accepts the bare address or the whole link copied from the switchboard. Returns null for anything else. */
export function hubOf(text) {
  let s = String(text ?? '').trim();
  try {
    s = decodeURIComponent(s.includes('#sync=') ? s.split('#sync=')[1] : s).replace(/\/+$/, '').toLowerCase();
  } catch {
    return null;
  }
  return HUB.test(s) ? s : null;
}
export const isThisComputer = (hub) => hub.startsWith('http://127.0.0.1');
export const hubName = (hub) => (isThisComputer(hub) ? '這台電腦上的 AI 總機' : ` AI 總機（${hub.slice(8)}）`);

/** Chrome asks before a website may reach a program on this computer; "no" looks like any other failure. */
const refused = async (hub) => {
  try {
    return isThisComputer(hub) && (await navigator.permissions.query({ name: 'loopback-network' })).state === 'denied';
  } catch {
    return false; // this browser has no such permission
  }
};

const stored = () => {
  try {
    return hubOf(localStorage.getItem(KEY));
  } catch {
    return null;
  }
};
const store = (hub) => {
  try {
    if (hub) localStorage.setItem(KEY, hub);
    else localStorage.removeItem(KEY);
  } catch {
    /* best effort */
  }
};

export function useWatchSync(marks, setMarks) {
  const [hub, setHub] = useState(stored);
  const [state, setState] = useState('wait'); // 'wait' | 'ok' | 'off' (cannot reach the switchboard) | 'refused' (the browser blocks it)
  const now = useRef({ marks, hub });
  now.current = { marks, hub };
  const sent = useRef(''); // what the switchboard is known to have
  const busy = useRef(false);
  const again = useRef(false); // something changed while a sync was under way
  const fresh = useRef(false); // just paired: the browser may first ask whether this page can reach the computer

  const sync = useCallback(async (patience = 8_000) => {
    const { hub: to, marks: mine } = now.current;
    if (!to) return;
    if (busy.current) {
      again.current = true;
      return;
    }
    busy.current = true;
    try {
      const res = await fetch(`${to}/api/watchlist`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-ai-hub': '1' },
        body: JSON.stringify({ marks: mine }),
        credentials: 'omit',
        signal: AbortSignal.timeout(patience),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const theirs = clean((await res.json()).marks);
      if (now.current.hub !== to) return; // stopped or moved while waiting
      sent.current = JSON.stringify(mine);
      setMarks((m) => {
        const next = merge(m, theirs);
        if (m === mine) sent.current = JSON.stringify(next);
        return next;
      });
      setState('ok');
    } catch {
      const no = await refused(to);
      if (now.current.hub === to) setState(no ? 'refused' : 'off');
    } finally {
      busy.current = false;
      if (again.current) {
        again.current = false;
        sync();
      }
    }
  }, [setMarks]);

  // On opening, on coming back to the page, and now and then while it is being looked at.
  useEffect(() => {
    if (!hub) return undefined;
    const look = () => document.visibilityState === 'visible' && sync();
    sync(fresh.current ? 60_000 : undefined);
    fresh.current = false;
    const t = setInterval(look, EVERY);
    document.addEventListener('visibilitychange', look);
    window.addEventListener('focus', look);
    window.addEventListener('online', look);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', look);
      window.removeEventListener('focus', look);
      window.removeEventListener('online', look);
    };
  }, [hub, sync]);

  // Right after a change made here.
  useEffect(() => {
    if (!hub || JSON.stringify(marks) === sent.current) return undefined;
    const t = setTimeout(() => sync(), 400);
    return () => clearTimeout(t);
  }, [hub, marks, sync]);

  const pair = useCallback((text) => {
    const to = hubOf(text);
    if (!to) return false;
    store(to);
    sent.current = '';
    fresh.current = true;
    setState('wait');
    setHub(to);
    return true;
  }, []);
  const stop = useCallback(() => {
    store(null);
    setHub(null);
  }, []);

  return { hub, state, pair, stop };
}
