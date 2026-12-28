import { NOTICE } from '../config/notices.js';
import { twDate } from '../lib/agenda.js';

/** The hand-written notes for one week. Gone by itself once the week is over (D-056). */
export default function Notices() {
  if (twDate() > NOTICE.until) return null;
  return (
    <section aria-labelledby="notice-title" className="card mt-6 px-5 py-5 md:px-6">
      <h2 id="notice-title" className="text-lg font-medium">{NOTICE.title}</h2>
      <p className="mt-0.5 text-sm text-mute">整理日期 {NOTICE.checked}。時間是台灣時間，另外註明的除外。</p>
      {NOTICE.groups.map((g) => (
        <div key={g.name} className="mt-5">
          <h3 className="font-medium">{g.name}</h3>
          <ul className="divide-y divide-hair">
            {g.items.map((x) => (
              <li key={x.text} className="py-2.5">
                <p>{x.text}</p>
                <p className="flex flex-wrap gap-x-3 text-sm text-mute">
                  {x.links.map(([label, url]) => <a key={url} href={url} target="_blank" rel="noreferrer" className="underline">{label}</a>)}
                </p>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <p className="mt-4 text-sm text-mute">{NOTICE.note}</p>
    </section>
  );
}
