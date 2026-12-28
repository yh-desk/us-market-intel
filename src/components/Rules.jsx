import { useState } from 'react';
import { RULE, halfFrom, isGreen, stopFrom } from '../quant/strategy.js';
import { fmtNum } from '../lib/format.js';
import { candidates, fmtDay, lightNote } from '../lib/intel.js';
import { Head, PageHead, Status } from './ui.jsx';

const PCT = Math.round(RULE.trail * 100);
const HALF = Math.round(RULE.half * 100);
const GUARD = Math.round(RULE.guard * 100);
const CAP = RULE.minCap / 1e8;
// Whole-account test on all listed US stocks (PLAN D-058, numbers copied from the raw output of the test). Yearly return and deepest fall.
const TESTS = [
  { name: '這套規則', a: ['18.3%', '30%'], b: ['11.3%', '40%'] },
  { name: '只看個股三成', a: ['16.1%', '30%'], b: ['10.5%', '20%'] },
  { name: '一直抱 QQQ', a: ['18.9%', '35%'], b: ['10.8%', '53%'] },
  { name: '一直抱 SPY', a: ['14.3%', '34%'], b: ['7.1%', '55%'] },
];

/** The current rule in plain words, with today's state next to each condition and a stop calculator. */
export default function Rules({ intel }) {
  const m = intel?.market;
  const at = intel ? candidates(intel).filter((c) => c.s.st === 2).length : 0;
  const buy = [
    ['大盤和半導體都沒轉弱', 'SPY 收盤在 200 日均線下，或費城半導體指數低於 200 日均線超過 2%，就是轉弱。費半要回到線上 2% 才算恢復。', m && <Status color={isGreen(m) ? '#1a9e4b' : '#d73a49'}>{lightNote(m)}，{fmtDay(m.date)}</Status>],
    [`市值 ${CAP} 億美元以上`, '避開太小的公司。', null],
    ['高於 200 日均線', '收盤高於過去 200 個交易日的平均。上市不到 200 個交易日，改看 50 日均線。', null],
    ['半年漲得比大盤多', '過去 126 個交易日的漲幅大於 SPY。', m && <span className="num">SPY 半年 {(m.r126 * 100).toFixed(1)}%</span>],
    [`每天平均波動 ${RULE.minAtr * 100}% 以上`, '太穩的股票不適合做波段。', null],
    ['收盤創歷史新高', '當天收盤價是這檔股票歷史上最高的日收盤價。', intel && <Status color={at ? '#1a9e4b' : '#a39b92'}>{at} 檔站上</Status>],
  ];
  return (
    <>
      <PageHead title="買賣規則" sub="和 TradingView 腳本用同一套。網站負責找標的，買賣點看腳本。" />
      <div className="grid items-start gap-x-3 gap-y-3 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div className="grid gap-3">
          <section className="card p-5 md:p-6">
            <h2 className="font-medium">資金：七成 QQQ，三成個股</h2>
            <ul className="mt-2 divide-y divide-hair">
              <li className="py-3">QQQ 一直抱，不跟著燈號進出。</li>
              <li className="py-3">個股最多 5 檔，每檔用個股資金的兩成。<span className="block text-sm text-mute">約是全部資金的 6%。</span></li>
            </ul>
          </section>
          <section className="card p-5 md:p-6">
            <h2 className="font-medium">買進個股：六項都成立才買</h2>
            <p className="mt-1 text-sm text-mute">收盤確認後，隔天開盤買。同時有好幾檔時，好公司在前，再照市值大到小，自己挑。</p>
            <ol className="mt-2 divide-y divide-hair">
              {buy.map(([t, note, now]) => (
                <li key={t} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-0.5 py-3">
                  <span className="min-w-0 flex-1 basis-64">{t}<span className="block text-sm text-mute">{note}</span></span>
                  {now && <span className="shrink-0 text-sm">{now}</span>}
                </li>
              ))}
            </ol>
          </section>
          <section className="card p-5 md:p-6">
            <h2 className="font-medium">賣出個股：哪一項先到就照哪一項</h2>
            <ul className="mt-2 divide-y divide-hair">
              <li className="py-3">大盤或半導體轉弱：隔天開盤全賣，QQQ 照抱。</li>
              <li className="py-3">漲到買進價加 {HALF}%：先賣一半。</li>
              <li className="py-3">漲過 {GUARD}% 以後，又跌回買進價：全賣。<span className="block text-sm text-mute">停損價會多留 {RULE.fee * 100}% 補手續費，賺過的不要變成賠。</span></li>
              <li className="py-3">從買進後最高價回落 {PCT}%：全賣。<span className="block text-sm text-mute">股價創新高，停損價跟著上移；股價下跌，停損價不動。盤中碰到就賣，遇到跳空，成交價可能更低。</span></li>
            </ul>
          </section>
          <section className="card p-5 md:p-6">
            <h2 className="font-medium">只提醒，自己決定</h2>
            <ul className="mt-2 divide-y divide-hair">
              <li className="py-3">考慮換股：半年輸給大盤，而且低於 200 日均線。<span className="block text-sm text-mute">測試中一出現就賣，兩段時間都賺得比較少。</span></li>
              <li className="py-3">考慮換股：所屬族群的 ETF 跌破 200 日均線。<span className="block text-sm text-mute">測試中一出現就賣，2005–2015 年比較好，2016–2026 年比較差。</span></li>
              <li className="py-3">帶量上漲：均線由上往下是 5、10、20、60 日，當天上漲，成交量是平常的兩倍以上。</li>
            </ul>
          </section>
        </div>
        <StopCalculator />
      </div>

      <Head title="過去測試的結果" className="mt-10" />
      {/* A phone shows one period under the other, so no column hides behind a scroll. */}
      <div className="grid gap-3 sm:hidden">
        {[['2016–2026 年', 'a'], ['2005–2015 年', 'b']].map(([period, k]) => (
          <table key={k} className="card num w-full border-separate border-spacing-0 px-5 py-2 text-right">
            <thead className="text-sm text-mute">
              <tr>
                <th scope="col" className="py-2 text-left font-normal">{period}</th>
                <th scope="col" className="py-2 font-normal">平均每年</th>
                <th scope="col" className="py-2 font-normal">最大回落</th>
              </tr>
            </thead>
            <tbody>
              {TESTS.map((t) => (
                <tr key={t.name}>
                  <th scope="row" className="border-t border-hair py-2.5 text-left font-medium">{t.name}</th>
                  <td className="border-t border-hair font-medium">{t[k][0]}</td>
                  <td className="border-t border-hair">{t[k][1]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ))}
      </div>
      <div className="card py-1 max-sm:hidden">
        <table className="num w-full min-w-[34rem] table-fixed border-collapse text-right">
          <thead className="text-sm text-mute">
            <tr>
              <th scope="col" rowSpan={2} className="py-2 pl-5 text-left align-bottom font-normal">做法</th>
              <th scope="colgroup" colSpan={2} className="px-3 pt-2 text-center font-normal">2016–2026 年</th>
              <th scope="colgroup" colSpan={2} className="px-3 pt-2 text-center font-normal">2005–2015 年</th>
            </tr>
            <tr>
              <th scope="col" className="px-3 pb-2 font-normal">平均每年</th><th scope="col" className="px-3 pb-2 font-normal">最大回落</th>
              <th scope="col" className="px-3 pb-2 font-normal">平均每年</th><th scope="col" className="px-3 pb-2 pr-5 font-normal">最大回落</th>
            </tr>
          </thead>
          <tbody>
            {TESTS.map((t) => (
              <tr key={t.name} className="border-t border-hair">
                <th scope="row" className="py-3 pl-5 text-left font-medium">{t.name}</th>
                <td className="px-3 font-medium">{t.a[0]}</td><td className="px-3">{t.a[1]}</td>
                <td className="px-3 font-medium">{t.b[0]}</td><td className="px-3 pr-5">{t.b[1]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-4 max-w-[70ch] space-y-1 text-sm text-mute">
        <p>整個帳戶一起算：七成 QQQ、三成個股，每年第一個交易日調回七比三。最近十年賺得比全部放 QQQ 少一點，最大回落也比較小。</p>
        <p>大跌的年份還是會賠：2008 年賠 29%（QQQ 賠 42%、SPY 賠 37%），2022 年賠 28%（QQQ 賠 33%、SPY 賠 18%）。</p>
        <p>個股大約一半的交易賺錢，賺的平均賺 18%，賠的平均賠 7% 到 9%，一筆平均抱 56 到 65 天。</p>
        <p>這些年份在訂規則時都看過，也不含已下市的股票，實際可能更差。沒有算稅。這是過去的統計，不是投資建議。</p>
      </div>
    </>
  );
}

function StopCalculator() {
  const [f, setF] = useState({ buy: '100', high: '120', cash: '10000' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const [buy, high, cash] = [f.buy, f.high, f.cash].map(Number);
  const ok = buy > 0;
  const top = Math.max(buy, high || 0);
  const stop = stopFrom(top, buy);
  const shares = ok && cash > 0 ? Math.floor(cash / buy) : 0;
  const result = shares * (stop - buy);
  const input = 'num mt-1 block min-h-11 w-full rounded-xl border border-edge bg-canvas px-3 text-right text-base text-ink focus:border-ink';
  return (
    <section className="card p-5 md:p-6 lg:sticky lg:top-20">
      <h2 className="font-medium">算停損和停利</h2>
      <div className="mt-3 grid grid-cols-2 gap-3 text-sm text-mute">
        <label>買進價<input name="buy" autoComplete="off" inputMode="decimal" value={f.buy} onChange={set('buy')} className={input} /></label>
        <label>買進後最高價<input name="high" autoComplete="off" inputMode="decimal" value={f.high} onChange={set('high')} className={input} /></label>
        <label className="col-span-2">投入金額（美元）<input name="cash" autoComplete="off" inputMode="decimal" value={f.cash} onChange={set('cash')} className={input} /></label>
      </div>
      <dl className="mt-4 divide-y divide-hair border-t border-hair" aria-live="polite">
        <Line label="停損價" big>{ok ? fmtNum(stop) : '—'}</Line>
        <Line label="漲到這裡先賣一半">{ok ? fmtNum(halfFrom(buy)) : '—'}</Line>
        <Line label="可以買的股數">{ok ? shares.toLocaleString('en-US') : '—'}</Line>
        <Line label={result >= 0 ? '碰到停損時賺' : '碰到停損時賠'}>{ok ? `${fmtNum(Math.abs(result), 0)} 美元` : '—'}</Line>
      </dl>
      <p className="mt-2 text-sm text-mute">還沒漲過買進價時，最高價填買進價。以全部股數計算，沒有算先賣的一半、手續費和跳空。</p>
    </section>
  );
}

function Line({ label, big = false, children }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2.5">
      <dt className="text-sm text-mute">{label}</dt>
      <dd className={`num font-medium ${big ? 'text-xl' : ''}`}>{children}</dd>
    </div>
  );
}
