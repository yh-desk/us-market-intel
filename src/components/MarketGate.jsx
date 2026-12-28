import { fmtNum } from '../lib/format.js';
import { fmtDay, lightNote } from '../lib/intel.js';
import { isGreen } from '../quant/strategy.js';
import { Pct, Status } from './ui.jsx';
import Icon from './Icon.jsx';

const GOOD = '#1a9e4b';
const BAD = '#d73a49';

/** The light decides whether anything may be bought, so it stands above every list (D-028). Since V7.8 it has two halves (D-058). */
export default function MarketGate({ intel, onTab }) {
  const m = intel.market;
  const green = isGreen(m);
  const halves = [['大盤 SPY', m], ...(m.semi ? [['費城半導體', m.semi]] : [])];

  return (
    <section className="card flex flex-wrap items-center gap-x-8 gap-y-4 px-5 py-4 md:px-6" aria-label="市場燈號">
      <div className="flex min-w-0 flex-1 basis-80 items-center gap-4">
        <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sec2">
          <Icon name={green ? 'check' : 'pause'} className="h-6 w-6" />
          <span className="absolute -right-0.5 -top-0.5 h-3.5 w-3.5 rounded-full border-2 border-surface" style={{ background: green ? GOOD : BAD }} />
        </span>
        <div className="min-w-0">
          <h2 className="text-xl font-medium">{green ? '可以找買點' : `${lightNote(m)}，先不要買個股`}</h2>
          <p className="mt-0.5 text-sm text-mute">
            {green ? '大盤和半導體都沒轉弱。條件都成立的股票，照腳本買。' : `照規則，手上的個股在轉弱隔天開盤賣掉，QQQ 照抱。${waitFor(m)}才恢復。`}
            <a href="#more" onClick={(e) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); onTab('more'); }} className="ml-1 whitespace-nowrap text-ink underline decoration-edge underline-offset-4 hover:decoration-ink">看走勢</a>
          </p>
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-x-8 gap-y-2 max-sm:w-full">
        {halves.map(([label, h]) => (
          <div key={label}>
            <dt className="whitespace-nowrap text-sm text-mute">{label}</dt>
            <dd>
              <Status color={h.up ? GOOD : BAD} className="whitespace-nowrap font-medium">{h.up ? '沒轉弱' : '轉弱'}</Status>
              <span className="block whitespace-nowrap text-sm text-mute">離 200 日線 <Pct value={h.close / h.m200 - 1} digits={1} /></span>
              <span className="num block whitespace-nowrap text-sm text-mute">{fmtDay(h.date)} 收 {fmtNum(h.close)}</span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** What has to happen before buying starts again. The averages move, so the prices are today's. */
function waitFor(m) {
  const spy = !m.up && `SPY 收盤站上 ${fmtNum(m.m200)}`;
  const semi = m.semi?.up === false && `費半收盤到 ${fmtNum(m.semi.m200 * 1.02, 0)} 以上`;
  return [spy, semi].filter(Boolean).join('，而且');
}
