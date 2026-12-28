// 一週注意事項，顯示在行事曆頁（D-059）。時間是台灣時間，寫「美國」的日期除外。
// 只放接下來會影響大盤的事，換週時整份換掉。過了 until（台灣日期）就自動不顯示。
export const NOTICE = {
  title: '12/29 至 1/2 注意事項',
  checked: '2026-12-29',
  until: '2027-01-02',
  groups: [
    {
      name: '先看這三件',
      items: [
        { text: '美軍 12/28 空襲古巴。川普表示，古巴如果報復會有更強的攻擊；美國官員說目前沒有計畫再打。古巴外長否認正在和美國談判。', links: [['NBC', 'https://www.nbcnews.com/world/cuba/live-blog/live-updates-us-launches-precision-strike-cuba-trump-rcna616709'], ['CNBC', 'https://www.cnbc.com/2026/12/28/trump-cuba-strikes-press-conference.html']] },
        { text: 'AI 晶片出口管制法案：川普 12/27 說不簽署，也不否決，讓它自動成為法律。依送交總統的日期推算，大約是 1/2 中午過後。內容包括禁止把 Nvidia 較先進的 Blackwell 晶片賣到中國。', links: [['CNBC', 'https://www.cnbc.com/2026/12/27/trump-chip-export-control-bill.html'], ['美國政府出版局', 'https://www.govinfo.gov/bulkdata/BILLSTATUS/119/s/BILLSTATUS-119s6088.xml']] },
        { text: '12/31 03:00　聯準會公布 12 月會議紀錄。那次會議升息 1 碼，利率是 4% 到 4.25%。', links: [['聯準會', 'https://www.federalreserve.gov/newsevents/2026-december.htm'], ['CNBC', 'https://www.cnbc.com/2026/12/28/trump-fed-rates-inflation-warsh.html']] },
      ],
    },
    {
      name: '休市與收盤',
      items: [
        { text: '股市正常交易到 12/31，每天 22:30 到隔天 05:00。1/1 元旦休市。', links: [['紐約證交所', 'https://www.nyse.com/markets/hours-calendars']] },
        { text: '債市 1/1 凌晨 03:00 提早收盤，1/1 休市。', links: [['SIFMA', 'https://www.sifma.org/resources/general/holiday-schedule/']] },
      ],
    },
    {
      name: '其他經濟數據',
      items: [
        { text: '12/29 22:00　Case-Shiller 房價指數（10 月）', links: [['FRED', 'https://fred.stlouisfed.org/series/CSUSHPINSA']] },
        { text: '12/30 22:45　芝加哥採購經理人指數（12 月）', links: [['MNI', 'https://www.mnimarkets.com/chicago-business-barometer-aka-chicago-pmi-publication-calendar']] },
        { text: '12/31 21:30　初領失業金人數', links: [['FRED', 'https://fred.stlouisfed.org/series/ICSA']] },
      ],
    },
    {
      name: '貿易與關稅',
      items: [
        { text: '中國警告會對晶片法案採取反制。路透引述消息人士，中國考慮擴大稀土出口限制，還不是官方宣布。', links: [['路透（BNN Bloomberg 轉載）', 'https://www.bnnbloomberg.ca/business/international/2026/12/23/china-weighs-broader-rare-earth-export-curbs-in-showdown-over-us-chip-bill-sources-say-reuters-exclusive/'], ['CNBC', 'https://www.cnbc.com/2026/12/27/trump-chip-export-control-bill.html']] },
        { text: '美中貿易休戰延到 2027/7/10，雙方都已證實。', links: [['中國商務部', 'https://www.mofcom.gov.cn/syxwfb/art/2026/art_8d531b1eee53428a96bc0f47f3cb428d.html'], ['半島電視台', 'https://www.aljazeera.com/economy/2026/12/24/us-and-china-extend-trade-truce-by-6-months-trump-administration-says']] },
        { text: '加拿大汽車和零件的關稅，可能在美國 1/1 從 25% 調高到 50%。截至 12/28 還沒有正式命令，也可能延後。', links: [['CNBC', 'https://www.cnbc.com/2026/12/28/trump-canada-auto-tariffs-jan-1.html']] },
        { text: '軟墊木製家具（例如沙發）的關稅原訂美國 1/1 從 25% 調高到 30%，廚櫃和浴櫃從 25% 調高到 50%。沒查到是否再延後。', links: [['GHY', 'https://www.ghy.com/trade-compliance/us-tariffs-lumber-upholstered-furniture-cabinets-vanities/']] },
      ],
    },
    {
      name: '公司消息',
      items: [
        { text: 'Nvidia：標普 12/22 把信評從 AA 降到 AA-，展望負向，理由是公司治理和可能違反出口管制。標普同時說它的業務和財務仍然穩健。', links: [['Anadolu', 'https://aa.com.tr/en/economy/sp-cuts-nvidia-s-credit-rating-over-governance-concerns-potential-export-control-violations/4167717']] },
      ],
    },
  ],
  note: '整理後的新消息不會自動更新，沒列出來不代表沒有。這是資訊整理，不是投資建議。',
};
