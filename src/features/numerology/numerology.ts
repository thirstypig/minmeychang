// Her number reading (號碼學), from the slides of her talk "Numerology 號碼學"
// (主講人：Min Mey Chang). The slides came in two versions, English and
// Chinese, and the Chinese one is the fuller of the two.
//
// Copy rules:
// - The Chinese is hers. It follows her slides line for line, changing only
//   punctuation to Taiwan full-width form ("...." became 等).
// - The English starts from her English slides, with spelling corrected
//   ("perminent"), and adds what only her Chinese slides say (白做白跑白忙,
//   像救火隊, 夫妻不一樣，才能活到天亮). Each English line translates the
//   Chinese line it is paired with.
// - Nothing here comes from other numerology systems. Her method is not
//   published anywhere we could find (searched 2026-11-30), so it is shown as
//   her own teaching. General Chinese number customs are a separate,
//   labeled section with their own sources: see `customs` below.
//
// The reading rules (`readNumber`) were settled by James on 2026-11-30, since
// the slides list meanings but not how to combine them:
// - every digit counts, read left to right (all ten digits of a phone number,
//   area code included; letters on a plate are skipped);
// - a 7, 8 or 9 in FIRST place has its own meaning; anywhere else 7 reads as
//   1, 8 as 2 and 9 as 3 (her slides group them as 1/7, 2/8, 3/9);
// - a 5 in first place adds "spend money first, then earn it";
// - a double 3 or double 6 counts only side by side (33, 66), and 9 does not
//   stand in for 3 there;
// - a 0 strengthens the digit before it (her 倍數, "multiple"), and a 0
//   between two digits also marks a pause (her 停頓);
// - a 0 at the very start has nothing to strengthen, so it is dropped, and
//   first place still means the number's own first digit: in 0912… the 9
//   reads as 3 (James, 2026-11-30, second design pass).

export type Bi = { en: string; zhHant: string }

/** A digit's meaning card. `digits` are the ones it covers anywhere in a
 *  number; `starting` cards apply only to the first digit. */
export type Meaning = {
  id: string
  /** Shown as the card's title, e.g. "1 / 7". */
  label: Bi
  points: Bi[]
}

export const meanings = {
  one: {
    id: 'digit-1',
    label: { en: '1 / 7', zhHant: '1 / 7' },
    points: [
      { en: 'A starting point', zhHant: '起步' },
      { en: 'A beginning, or retirement', zhHant: '剛開始或退休' },
      { en: 'Average, ordinary', zhHant: '平平、普通' },
      { en: 'Smooth: no great highs and no great lows', zhHant: '沒有大好亦沒有大壞' },
    ],
  },
  two: {
    id: 'digit-2',
    label: { en: '2 / 8', zhHant: '2 / 8' },
    points: [
      { en: 'Busy, both parents and children', zhHant: '勞碌（父母與子女）' },
      { en: 'Much work and running around for little return', zhHant: '白做白跑白忙' },
      { en: 'Always on the go, with little spare time', zhHant: '跑來跑去、閒不住' },
      { en: 'Much volunteer work', zhHant: '義工' },
      { en: "Good for children's growth", zhHant: '益於子女成長' },
    ],
  },
  three: {
    id: 'digit-3',
    label: { en: '3 / 9', zhHant: '3 / 9' },
    points: [{ en: 'Happiness and joy', zhHant: '開心、歡喜' }],
  },
  four: {
    id: 'digit-4',
    label: { en: '4', zhHant: '4' },
    points: [
      { en: 'A lot going on', zhHant: '事情多' },
      { en: 'Gossip and rumors', zhHant: '是非多' },
      { en: 'Lawsuits', zhHant: '官司' },
      {
        en: "Those who can solve other people's problems (lawyers, CPAs, doctors and other professionals) should help others often",
        zhHant: '如果你有能力解決人家的問題（如律師、會計師、醫師等專業人士），要經常幫助人',
      },
      { en: 'Like a firefighting crew', zhHant: '像救火隊' },
    ],
  },
  five: {
    id: 'digit-5',
    label: { en: '5', zhHant: '5' },
    points: [{ en: 'Money coming in; wealth', zhHant: '賺錢、財富' }],
  },
  six: {
    id: 'digit-6',
    label: { en: '6', zhHant: '6' },
    points: [
      { en: 'Single', zhHant: '單身' },
      { en: 'Personal freedom, with no one in charge of you', zhHant: '自由、沒人管' },
      {
        en: 'The woman runs the household (her husband need only applaud, encourage, praise and comfort her)',
        zhHant: '女人當家（丈夫只需要拍手、鼓勵、讚美、安慰）',
      },
      {
        en: 'Husband and wife being different is what makes a marriage last',
        zhHant: '夫妻不一樣，才能活到天亮',
      },
      {
        en: 'A couple must not argue over who is right, or both get hurt',
        zhHant: '夫妻不能爭理，否則兩敗俱傷',
      },
    ],
  },
  zero: {
    id: 'digit-0',
    label: { en: '0', zhHant: '0' },
    points: [
      { en: 'Multiplies', zhHant: '倍數' },
      { en: 'A zero between highs and lows means a pause', zhHant: '如大好大壞中有零，表示停頓' },
    ],
  },
} satisfies Record<string, Meaning>

/** Meanings that apply only when the digit comes first. */
export const startingMeanings = {
  5: {
    id: 'start-5',
    label: { en: '5 first', zhHant: '5 開頭' },
    points: [{ en: 'Spend money first, then earn it', zhHant: '五開頭要先花錢再賺錢' }],
  },
  7: {
    id: 'start-7',
    label: { en: '7 first', zhHant: '7 開頭' },
    points: [
      { en: 'Long-lasting, permanent', zhHant: '永久、長時間' },
      { en: 'Average', zhHant: '平平' },
    ],
  },
  8: {
    id: 'start-8',
    label: { en: '8 first', zhHant: '8 開頭' },
    points: [
      { en: 'The same as 2', zhHant: '同數字二一樣' },
      { en: 'Busy', zhHant: '勞碌' },
    ],
  },
  9: {
    id: 'start-9',
    label: { en: '9 first', zhHant: '9 開頭' },
    points: [
      { en: 'Many changes', zhHant: '多變化' },
      { en: 'Great highs and great lows', zhHant: '大好大壞' },
    ],
  },
} satisfies Record<number, Meaning>

/** Side-by-side pairs. */
export const pairMeanings = {
  33: {
    id: 'pair-33',
    label: { en: 'Double 3', zhHant: '兩個三' },
    points: [
      {
        en: 'Happy occasions, such as birthdays, weddings and new babies',
        zhHant: '有喜事（例如：慶生、生育、結婚等）',
      },
    ],
  },
  66: {
    id: 'pair-66',
    label: { en: 'Double 6', zhHant: '兩個六' },
    points: [{ en: 'Two 6s can easily lead to separation', zhHant: '兩個六會容易分開' }],
  },
} satisfies Record<number, Meaning>

/** Where her slide puts each digit on the hand. Her slide shows the same
 *  layout on a right hand (English) and a left hand (Chinese), as a menu: each
 *  number linked to its slide. */
export const handLayout: { finger: 'index' | 'middle' | 'ring'; at: 'tip' | 'base'; label: string; card: string }[] = [
  { finger: 'index', at: 'base', label: '1 (7)', card: meanings.one.id },
  { finger: 'index', at: 'tip', label: '2 (8)', card: meanings.two.id },
  { finger: 'middle', at: 'tip', label: '3 (9)', card: meanings.three.id },
  { finger: 'ring', at: 'tip', label: '4', card: meanings.four.id },
  { finger: 'ring', at: 'base', label: '5', card: meanings.five.id },
  { finger: 'middle', at: 'base', label: '6', card: meanings.six.id },
]

const byDigit: Record<number, Meaning> = {
  0: meanings.zero,
  1: meanings.one,
  2: meanings.two,
  3: meanings.three,
  4: meanings.four,
  5: meanings.five,
  6: meanings.six,
  7: meanings.one,
  8: meanings.two,
  9: meanings.three,
}

export type ReadStep = {
  digit: number
  /** 0-based position among the digits. */
  position: number
  /** The digit it reads as: 7→1, 8→2, 9→3 after first place. */
  readsAs: number
  /** Cards that apply, in order. */
  meanings: Meaning[]
  /** For a 0: the digit it strengthens. Leading zeros are dropped, so every
   *  0 left in a reading has one. */
  strengthens?: number
  /** For a 0 with digits on both sides. */
  pause?: boolean
}

export type Reading = {
  digits: number[]
  steps: ReadStep[]
  /** Side-by-side pairs found, each run reported once (333 is one double 3). */
  pairs: { meaning: Meaning; position: number }[]
}

/** Read a phone number, address or plate by her rules. Anything that is not
 *  a digit (spaces, dashes, parentheses, letters) is skipped. */
export function readNumber(input: string): Reading {
  const digits = [...input].filter((c) => c >= '0' && c <= '9').map(Number)
  const lead = digits.findIndex((d) => d !== 0)
  const steps: ReadStep[] = digits.map((digit, position) => {
    const first = position === 0
    if (digit === 0) {
      // A run of zeros strengthens the last nonzero digit before it.
      let back = position - 1
      while (back >= 0 && digits[back] === 0) back--
      const strengthens = back >= 0 ? digits[back] : undefined
      const after = digits.slice(position + 1).some((d) => d !== 0)
      return {
        digit,
        position,
        readsAs: 0,
        meanings: [meanings.zero],
        strengthens,
        pause: strengthens !== undefined && after,
      }
    }
    if (first && (digit === 7 || digit === 8 || digit === 9)) {
      return { digit, position, readsAs: digit, meanings: [startingMeanings[digit]] }
    }
    const readsAs = digit > 6 ? digit - 6 : digit
    const cards = [byDigit[digit]!]
    if (first && digit === 5) cards.push(startingMeanings[5])
    return { digit, position, readsAs, meanings: cards }
  })
  // Leading zeros are dropped (see the rules above); positions stay as typed.
  steps.splice(0, lead === -1 ? steps.length : lead)

  const pairs: Reading['pairs'] = []
  for (let i = 1; i < digits.length; i++) {
    const d = digits[i]
    if ((d === 3 || d === 6) && digits[i - 1] === d && digits[i - 2] !== d) {
      pairs.push({ meaning: pairMeanings[d === 3 ? 33 : 66], position: i - 1 })
    }
  }
  return { digits, steps, pairs }
}

/** Every card on the page, for the copy tests. */
export const allMeanings: Meaning[] = [
  ...Object.values(meanings),
  ...Object.values(startingMeanings),
  ...Object.values(pairMeanings),
]

/** Background: widely held Chinese number customs, NOT her teaching. Shown
 *  in its own labeled section so readers can see where her reading agrees
 *  and where it differs. Researched 2026-11-30; every claim is from a source
 *  that was opened. Left out on purpose: the minute the 2008 Olympics
 *  opened (sources disagree, 8:00 or 8:08 pm), the years older Taiwan plate
 *  series dropped 4 (weak sources only), and 0 = 良 (one line, one source). */
export type Custom = {
  digit: string
  /** The general custom. Shown on the public page too. */
  text: Bi
  /** How her reading compares. Her method, so hidden page only. */
  hers: Bi
  sources: { title: string; url: string }[]
}

export const customs: Custom[] = [
  {
    digit: '8',
    text: {
      en: 'Widely seen as the luckiest digit, because 八 (bā) sounds like 發 (fā), "to prosper." Beijing opened the 2008 Olympics on 8/8/08, and in 2003 Sichuan Airlines paid ¥2.33 million for the phone number 8888-8888.',
      zhHant:
        '一般視為最吉利的數字，因為「八」與「發」音近。北京奧運於 2008 年 8 月 8 日開幕；四川航空於 2003 年以人民幣 233 萬元購得電話號碼 8888-8888。',
    },
    hers: {
      en: 'Her reading differs: 8 is busy.',
      zhHant: '她的解讀不同：8 代表勞碌。',
    },
    sources: [
      { title: 'NPR', url: 'https://www.nhpr.org/2008-08-08/olympics-open-with-spotlight-on-chinese-culture' },
      { title: 'Sina Finance', url: 'https://finance.sina.com.cn/roll/20060608/0515733778.shtml' },
    ],
  },
  {
    digit: '4',
    text: {
      en: 'Widely avoided, because 四 (sì) sounds like 死 (sǐ), "death." Taiwan\'s new-format license plates, issued since 2012, leave out the digit 4, and a person in Taiwan whose national ID number ends in 4 may ask for a new one.',
      zhHant:
        '一般多會避開，因為「四」與「死」音近。臺灣自 2012 年起發放的新式車牌不使用數字 4；身分證字號末碼為 4 者，也可申請更換。',
    },
    hers: {
      en: 'Her reading is milder: 4 brings many matters, gossip and lawsuits.',
      zhHant: '她的解讀較為和緩：4 代表事情多、是非多與官司。',
    },
    sources: [
      { title: 'Mirror Media', url: 'https://www.mirrormedia.mg/story/20261104edi034' },
      { title: 'TVBS', url: 'https://news.tvbs.com.tw/life/1183366' },
    ],
  },
  {
    digit: '6',
    text: {
      en: 'Commonly seen as lucky, for things going smoothly: 六 (liù) sounds like 溜 (liū), "to flow."',
      zhHant:
        '一般視為吉利，象徵順利，因為「六」與「溜」音近。',
    },
    hers: {
      en: 'Her reading differs: 6 means independence and a woman in charge, and two 6s side by side can mean separation.',
      zhHant: '她的解讀不同：6 代表自由、女人當家，兩個六相鄰則容易分開。',
    },
    sources: [{ title: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Numbers_in_Chinese_culture' }],
  },
  {
    digit: '9',
    text: {
      en: 'Commonly seen as lucky, and popular for weddings, because 九 (jiǔ) sounds like 久 (jiǔ), "long-lasting."',
      zhHant:
        '一般視為吉利，婚禮尤其喜用，因為「九」與「久」同音。',
    },
    hers: {
      en: 'In her reading 9 reads as 3, happiness, except as the first digit, where it means great highs and great lows.',
      zhHant: '在她的解讀中，9 同 3，代表開心；唯有作為開頭時，代表大好大壞。',
    },
    sources: [{ title: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Numbers_in_Chinese_culture' }],
  },
  {
    digit: '2',
    text: {
      en: 'Commonly seen as good, from the saying 好事成雙, "good things come in pairs."',
      zhHant: '一般視為吉利，取「好事成雙」之意。',
    },
    hers: {
      en: 'In her reading 2 means busy, though good for children\'s growth.',
      zhHant: '在她的解讀中，2 代表勞碌，但益於子女成長。',
    },
    sources: [{ title: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Numbers_in_Chinese_culture' }],
  },
  {
    digit: '3',
    text: {
      en: 'Mixed: in Cantonese 三 sounds like 生, "life," but it can also suggest 散, "to scatter."',
      zhHant: '說法不一：粵語中「三」與「生」音近，但也可能令人聯想到「散」。',
    },
    hers: {
      en: 'In her reading 3 is happiness, and a double 3 means happy occasions.',
      zhHant: '在她的解讀中，3 代表開心，兩個三則有喜事。',
    },
    sources: [{ title: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Numbers_in_Chinese_culture' }],
  },
]

/** Worked examples on the page. The digit-by-digit reading is generated by
 *  readNumber at build time, so it can never disagree with the reader; the
 *  summary only restates her meanings for those digits. Chosen by James,
 *  2026-11-30. */
export type Example = {
  id: string
  kind: 'plate' | 'address'
  number: string
  title: Bi
  summary: Bi
}

export const examples: Example[] = [
  {
    id: 'example-plate',
    kind: 'plate',
    number: '33700',
    title: { en: 'A license plate: 33700', zhHant: '車牌：33700' },
    summary: {
      en: 'Happiness and joy, and because the two 3s sit side by side, happy occasions such as birthdays, weddings and new babies. The 7 is not the first digit, so it reads as 1: average and smooth, with no great highs or lows. The two 0s multiply it.',
      zhHant:
        '開心、歡喜；兩個三相鄰，有喜事（例如：慶生、生育、結婚等）。7 不在開頭，所以同 1：平平、普通，沒有大好也沒有大壞。後面兩個 0 為倍數，加強了它。',
    },
  },
  {
    id: 'example-address',
    kind: 'address',
    number: '1405',
    title: { en: 'A house number: 1405', zhHant: '門牌號碼：1405' },
    summary: {
      en: 'It opens with 1: a starting point, a beginning or retirement, smooth. Then 4: a lot going on, gossip and rumors, lawsuits, and a reminder to help others. The 0 multiplies the 4, and because it sits between two digits it also marks a pause before the 5: money coming in.',
      zhHant:
        '以 1 開頭：起步，剛開始或退休，平平、普通。接著是 4：事情多、是非多、官司，有能力解決問題的人要經常幫助人。0 為倍數，加強了 4；它夾在兩個數字之間，也表示停頓。最後是 5：賺錢、財富。',
    },
  },
]

/** The one line a reading's summary shows for a digit: the first line of its
 *  card, in her words. A 0 returns null, because what it says depends on the
 *  digit it strengthens (the page fills in "Multiplies the {n} before it"). */
export function stepGist(step: ReadStep): Bi | null {
  return step.digit === 0 ? null : step.meanings[0]!.points[0]!
}

/** Further reading on the PUBLIC Numerology page. Background on number reading
 *  in Chinese culture, NOT sources for her method, which has no published
 *  source we could find. From the 2026-11-30 research (three searches, English
 *  and Chinese; report kept outside the repo). Every URL was checked to load on
 *  2026-11-30. Left out on purpose: pages selling readings, and anything only
 *  seen as a search snippet. The Hong Kong plate-auction page returned 404. */
export type ReadingLink = { title: Bi; about: Bi; url: string }

export const readingLinks: ReadingLink[] = [
  {
    title: {
      en: 'Stéphanie Homola, The Art of Fate Calculation (introduction, PDF)',
      zhHant: 'Stéphanie Homola《The Art of Fate Calculation》導論（英文，PDF）',
    },
    about: {
      en: 'A historian on fate calculation in Taiwan today, and where it comes from.',
      zhHant: '一位史學者研究當今臺灣的命理推算及其淵源。',
    },
    url: 'https://www.berghahnbooks.com/downloads/intros/HomolaArt_intro.pdf',
  },
  {
    title: {
      en: 'Max Planck Institute for the History of Science: hand mnemonics',
      zhHant: '馬克斯・普朗克科學史研究所：掌訣研究（英文）',
    },
    about: {
      en: 'How diviners use the finger joints as a counting board.',
      zhHant: '命理師如何以手指關節作為計算盤。',
    },
    url: 'https://www.mpiwg-berlin.mpg.de/research/projects/hand-mnemonics-and-counting-skills-reducing-uncertainty-through-fate-computation',
  },
  {
    title: {
      en: 'Richard J. Smith, Fortune-tellers and Philosophers',
      zhHant: 'Richard J. Smith《Fortune-tellers and Philosophers》（英文）',
    },
    about: {
      en: 'A standard history of divination in traditional Chinese society (book).',
      zhHant: '中國傳統社會占卜史的經典著作（書籍）。',
    },
    url: 'https://www.routledge.com/Fortune-tellers-and-Philosophers-Divination-In-Traditional-Chinese-Society/Smith/p/book/9780367159801',
  },
  {
    title: {
      en: 'Fortin, Hill and Huang, "Superstition in the Housing Market" (PDF)',
      zhHant: 'Fortin、Hill、Huang〈房市中的迷信〉（英文，PDF）',
    },
    about: {
      en: 'Economists find house numbers with 4 and 8 change prices in Vancouver.',
      zhHant: '經濟學者發現，溫哥華門牌中的 4 與 8 會影響房價。',
    },
    url: 'https://econ.cms.arts.ubc.ca/wp-content/uploads/sites/38/2013/05/pdf_paper_nicole-fortin-supersitition-housing-market.pdf',
  },
  {
    title: {
      en: 'Shum, Sun and Ye, lucky numbers in phone numbers and homes',
      zhHant: 'Shum、Sun、Ye：電話號碼與住家樓層中的吉利數字（英文）',
    },
    about: {
      en: 'People who prefer 8 in their phone numbers choose floors with 8 too.',
      zhHant: '電話號碼偏好 8 的人，選擇樓層時也偏好 8。',
    },
    url: 'https://authors.library.caltech.edu/records/30sbc-4n849',
  },
  {
    title: { en: 'Wikipedia (Chinese): Xiao Liu Ren (小六壬)', zhHant: '維基百科：小六壬' },
    about: {
      en: 'A traditional method of divination counted on the fingers.',
      zhHant: '一種以手指推算的傳統占卜法。',
    },
    url: 'https://zh.wikipedia.org/zh-tw/%E5%B0%8F%E5%85%AD%E5%A3%AC',
  },
  {
    title: {
      en: 'yam News: a warning about paid "number energy" courses (Chinese)',
      zhHant: '蕃新聞：提醒留意收費的「數字易經」課程',
    },
    about: {
      en: 'A skeptical look at the commercial side of number reading.',
      zhHant: '以審慎眼光看數字解讀的商業面。',
    },
    url: 'https://n.yam.com/Article/20260731323907',
  },
]
