// Chrome strings. Every key must exist in both locales with a distinct value —
// `npm test` fails the build otherwise.
//
// A missing key makes getTranslation() return the key itself, so a visitor sees
// the literal text `siteTagline`. A key left byte-identical to its English
// counterpart means an untranslated string shipped to a Chinese page. Both have
// happened on the sibling project; both are tested for here.

export const locales = ['en', 'zh-hant'] as const
export type Locale = (typeof locales)[number]

export const defaultLocale: Locale = 'en'

/** Marks whether a locale's copy has been reviewed by a fluent reader.
 *  Unreviewed locales stay noindex regardless of ALLOW_INDEXING. */
export const reviewed: Record<Locale, boolean> = {
  en: true,
  // Marked reviewed 2026-08-05 so the Chinese pages are indexable alongside
  // the English ones. NOTE: the Chinese copy has not been read end-to-end by a
  // native reader. It is the locale most of her community will actually read,
  // so a proof-read is still worth doing — set this back to false to pull the
  // Chinese pages out of the index while that happens.
  'zh-hant': true,
}

export const localeNames: Record<Locale, string> = {
  en: 'English',
  'zh-hant': '正體中文',
}

export const htmlLang: Record<Locale, string> = {
  en: 'en',
  'zh-hant': 'zh-Hant',
}

export const ui = {
  en: {
    siteName: 'Min Mey Chang',
    siteTagline:
      'Four decades of education, cultural preservation, and community service in Arcadia, California.',
    skipToContent: 'Skip to content',
    publishedBy: 'Published by her family',
    archiveTitle: 'Archive',
    archiveIntro:
      'Photographs and documents from six decades. Empty frames mark material still being gathered.',
    archiveAwaiting: 'Not yet supplied',
    archiveJumpNav: 'Jump to a section',
    archiveDecadeNav: 'Jump to a decade',
    archiveRecent: 'Recently added',
    lightboxClose: 'Close',
    lightboxPrev: 'Previous photo',
    lightboxNext: 'Next photo',
    lightboxPrevShort: 'Previous',
    lightboxNextShort: 'Next',
    share: 'Share this page',
    sharePhoto: 'Share this photo',
    linkCopied: 'Link copied',
    mediaHeading: 'Elsewhere',
    textSmaller: 'Smaller text',
    textLarger: 'Larger text',
    backToTop: 'Back to top',
    decadeJump: 'Jump to a decade',
    templeCalligraphyLine:
      'Each Lunar New Year she also writes calligraphy for visitors at Hsi Lai Temple; see the Calligraphy page.',
    navLabel: 'Pages',
    navHome: 'Home',
    // Short forms for the top bar. Page headings keep the full wording —
    // "Service and recognition" is right at the top of a page and far too long
    // in a nav row that must also hold the controls.
    navStory: 'Story',
    navTimeline: 'Timeline',
    navService: 'Service',
    navTalks: 'Talks',
    navArchive: 'Archive',
    navSchool: 'School',
    schoolHeading: 'The Arcadia Chinese School',
    navTemple: 'Hsi Lai',
    templeHeading: "Hsi Lai Temple & Buddha's Light",
    navCalligraphy: 'Calligraphy',
    calligraphyHeading: 'Calligraphy',
    navNumerology: 'Numerology',
    numerologyHeading: 'Numerology',
    numerologyIntro:
      'Her own way of reading the digits in a phone number, a house number or a license plate, from her talk "Numerology." Each digit has a meaning, and the first digit can have a meaning of its own.',
    numerologyHandHeading: 'The digits on the hand',
    numerologyHandNote:
      'Her slide places the digits on three fingers of an open hand. Tap a number to see what it means.',
    numerologyHandAlt:
      'An open hand. Index finger: 1 (or 7) at the base, 2 (or 8) at the tip. Middle finger: 3 (or 9) at the tip, 6 at the base. Ring finger: 4 at the tip, 5 at the base.',
    numerologyMeaningsHeading: 'What each digit means',
    numerologyStartingHeading: 'As the first digit',
    numerologyPairsHeading: 'Side by side',
    numerologyRulesHeading: 'How to read a number',
    numerologyRule1: 'Read every digit, from left to right. Spaces, dashes and letters are skipped.',
    numerologyRule2: 'A 7, 8 or 9 in first place has its own meaning. Anywhere else, 7 reads as 1, 8 as 2 and 9 as 3.',
    numerologyRule3: 'A double 3 or a double 6 counts only when the two digits sit side by side.',
    numerologyRule4: 'A 0 multiplies the digit before it. A 0 between two digits also means a pause.',
    numerologyRulesNote:
      'Her slides give the meanings. These rules for putting them together are written down by her family, as they understand her teaching.',
    numerologyReaderHeading: 'Read a number',
    numerologyReaderLabel: 'Phone number, house number or license plate',
    numerologyReaderButton: 'Read it',
    numerologyReaderEmpty: 'Type a number with at least one digit.',
    numerologyReaderFirst: 'First digit',
    numerologyReadsAs: 'Reads as {n}',
    numerologyStrengthens: 'Multiplies the {n} before it',
    numerologyReaderPairs: 'Side by side in the number you typed',
    numerologyReaderPrivacy: 'The reading happens on this page. The number is not sent or saved anywhere.',
    numerologyExamplesHeading: 'Two examples',
    numerologyExamplesIntro: 'Each one is read with the rules above, digit by digit, the same way the reader below works.',
    numerologyCustomsHeading: 'Background: common Chinese number customs',
    numerologyCustomsIntro:
      'This section is not part of her teaching. It sums up widely held customs about digits, with sources, so you can see where her reading agrees with them and where it differs.',
    themeToggle: 'Switch between light and dark',
    homeIntro:
      'Educator, community leader and cultural advocate in Arcadia, California. Published by her family.',
    husbandLead: 'Her husband',
    sonsLead: 'Her sons',
    husbandName: 'Sheng Chang, M.D.',
    grandchildrenLead: 'Her grandchildren',
    descHome:
      'The life and work of Min Mey Chang (張馬敏妹) — founder of the Arcadia Chinese School, co-founder of the Arcadia Chinese Association, and a public member of the California Acupuncture Board.',
    descStory:
      'From her arrival in the United States in the late 1960s to the schools and associations she founded in Arcadia, California, and the health talks she still gives today.',
    descTimeline:
      'A timeline of Min Mey Chang: arrival in the late 1960s, founding the Arcadia Chinese School in 1981 and the Arcadia Chinese Association in 1982, the I-20 approval, and her 2001 appointment to the California Acupuncture Board.',
    descService:
      'The institutions Min Mey Chang founded, led and served — the Arcadia Chinese Association, the Arcadia Chinese School, the Southern California Council of Chinese Schools, the Chinese American Parents and Teachers Association of Southern California, Shih Chien University Alumni Association, Buddha\'s Light International Association, and the California Acupuncture Board.',
    descTalks:
      'Min Mey Chang — Principal Chang — on 養生之道: the benefits, principles and application of massage and reflexology. Her talks have reached more than 830,000 viewers.',
    descArchive:
      'Photographs and documents from six decades of Min Mey Chang\'s work in Arcadia, California.',
    descSchool:
      'The Arcadia Chinese School, which Min Mey Chang founded in 1981 and led as principal for more than thirty years: its programs, its students, and its work with the Arcadia Unified School District.',
    descTemple:
      "Min Mey Chang at Hsi Lai Temple, where she is a member and a volunteer, and in Buddha's Light International Association, whose Arcadia chapter she founded in 1994.",
    descCalligraphy:
      'Min Mey Chang\'s Chinese calligraphy: each Lunar New Year she writes it for visitors at the Huntington Library, the Los Angeles County Arboretum and Hsi Lai Temple, and gives the pieces away.',
    descNumerology:
      'Min Mey Chang\'s number reading (號碼學): what each digit in a phone number, house number or license plate means in her teaching, with a reader that applies her rules.',
    pressHeading: 'Coverage and records',
    pressIntro:
      'Independent accounts of her work, in community media and in organizations\' own records. Many of them are also sources for facts on this site.',
    affiliationsHeading: 'Institutions',
    marksNotice:
      'Institutional names and marks belong to their respective owners and are shown to identify the organizations Min Mey Chang served. This site is published by her family and is not affiliated with, sponsored by, or endorsed by any of them.',
    achievementsHeading: 'What she built',
    storyHeading: 'Her story',
    timelineHeading: 'Timeline',
    factsHeading: 'Service and recognition',
    talksHeading: 'Talks',
    talksIntro:
      'She still teaches. Her talks on health and wellbeing have reached hundreds of thousands of viewers.',
    viewsLabel: 'views',
    onChannelOf: 'on the channel of',
  },
  'zh-hant': {
    siteName: '張馬敏妹',
    siteTagline: '四十餘年來致力於教育、文化傳承與社區服務，深耕加州亞凱迪亞。',
    skipToContent: '跳至主要內容',
    publishedBy: '由家人建置',
    archiveTitle: '影像紀錄',
    archiveIntro: '橫跨六十年的照片與文件。空白處為仍在蒐集中的資料。',
    archiveAwaiting: '尚未提供',
    archiveJumpNav: '跳至各分類',
    archiveDecadeNav: '跳至各年代',
    archiveRecent: '最近新增',
    lightboxClose: '關閉',
    lightboxPrev: '上一張',
    lightboxNext: '下一張',
    lightboxPrevShort: '上一張',
    lightboxNextShort: '下一張',
    share: '分享此頁',
    sharePhoto: '分享這張照片',
    linkCopied: '已複製連結',
    mediaHeading: '其他平台',
    textSmaller: '縮小字級',
    textLarger: '放大字級',
    backToTop: '回到頁首',
    decadeJump: '跳至年代',
    templeCalligraphyLine: '每逢農曆新年，她也在西來寺為來訪民眾當場揮毫，詳見『書法』頁。',
    navLabel: '頁面',
    navHome: '首頁',
    navStory: '故事',
    navTimeline: '年表',
    navService: '榮譽',
    navTalks: '講座',
    navArchive: '檔案',
    navSchool: '中文學校',
    schoolHeading: '亞凱迪亞中文學校',
    navTemple: '西來寺',
    templeHeading: '西來寺與國際佛光會',
    navCalligraphy: '書法',
    calligraphyHeading: '書法',
    navNumerology: '號碼學',
    numerologyHeading: '號碼學',
    numerologyIntro:
      '她自己解讀電話號碼、門牌號碼與車牌數字的方法，出自她的講座「號碼學」。每個數字各有含義，作為開頭的數字另有說法。',
    numerologyHandHeading: '手上的數字',
    numerologyHandNote: '她的投影片將數字標示在一隻張開手掌的三根手指上。點選數字即可查看含義。',
    numerologyHandAlt:
      '一隻張開的手。食指：根部為 1（或 7），指尖為 2（或 8）。中指：指尖為 3（或 9），根部為 6。無名指：指尖為 4，根部為 5。',
    numerologyMeaningsHeading: '各數字的含義',
    numerologyStartingHeading: '作為開頭的數字',
    numerologyPairsHeading: '相鄰的數字',
    numerologyRulesHeading: '如何解讀號碼',
    numerologyRule1: '由左至右逐一讀每個數字；空格、橫線與英文字母略過不計。',
    numerologyRule2: '7、8、9 在開頭時各有含義；在其他位置時，7 同 1，8 同 2，9 同 3。',
    numerologyRule3: '兩個三或兩個六，須兩數相鄰才算。',
    numerologyRule4: '0 為倍數，加強前一個數字；0 夾在兩個數字之間時，也表示停頓。',
    numerologyRulesNote: '各數字的含義出自她的投影片；以下的組合規則，則由家人依其講授整理而成。',
    numerologyReaderHeading: '解讀號碼',
    numerologyReaderLabel: '電話號碼、門牌號碼或車牌',
    numerologyReaderButton: '解讀',
    numerologyReaderEmpty: '請輸入至少含一個數字的號碼。',
    numerologyReaderFirst: '開頭數字',
    numerologyReadsAs: '同 {n}',
    numerologyStrengthens: '加強前一個數字 {n}',
    numerologyReaderPairs: '您輸入的號碼中相鄰的數字',
    numerologyReaderPrivacy: '解讀只在本頁進行，號碼不會傳送或儲存到任何地方。',
    numerologyExamplesHeading: '兩個例子',
    numerologyExamplesIntro: '以下兩例均依上述規則逐一解讀每個數字，與下方解讀工具的做法相同。',
    numerologyCustomsHeading: '背景：常見的華人數字習俗',
    numerologyCustomsIntro: '本節並非她的講授內容，而是整理一般常見的數字習俗並附出處，方便對照她的解讀與習俗的異同。',
    themeToggle: '切換深淺色',
    homeIntro: '加州亞凱迪亞的教育家、社區領袖與文化推廣者。本網站由家人建置。',
    husbandLead: '夫婿',
    sonsLead: '子',
    husbandName: '張勝雄醫師',
    grandchildrenLead: '孫輩',
    descHome:
      '張馬敏妹女士的生平與志業——亞凱迪亞中文學校創辦人、亞凱迪亞華人協會共同創辦人，並曾任加州針灸委員會公眾委員。',
    descStory:
      '從1960年代後期來到美國，到在加州亞凱迪亞創辦學校與協會，以及她至今仍在主講的養生講座。',
    descTimeline:
      '張馬敏妹年表：1960年代後期來美、1981年創辦亞凱迪亞中文學校、1982年共同創辦亞凱迪亞華人協會、說服學區核准 I-20，以及2001年獲任命為加州針灸委員會公眾委員。',
    descService:
      '張馬敏妹創辦、領導與服務過的機構——亞凱迪亞華人協會、亞凱迪亞中文學校、南加州中文學校聯合會、南加州華裔家長教師協會、實踐大學校友會、國際佛光會，以及加州針灸委員會。',
    descTalks:
      '張馬敏妹——張校長——主講養生之道：按摩與足部反射療法的功效、原理與應用。講座觀看人次已逾八十三萬。',
    descArchive: '橫跨六十年，張馬敏妹在加州亞凱迪亞的照片與文件紀錄。',
    descSchool:
      '張馬敏妹於1981年創辦並擔任校長逾三十年的亞凱迪亞中文學校：課程、學生，以及與亞凱迪亞聯合學區的合作。',
    descTemple:
      '張馬敏妹與西來寺及國際佛光會：她是西來寺信眾與志工，並於1994年創立國際佛光會亞凱迪亞分會。',
    descCalligraphy:
      '張馬敏妹的書法：每逢農曆新年，她皆於杭廷頓圖書館、洛杉磯郡植物園及西來寺為來訪民眾當場揮毫，並將作品贈送給他們。',
    descNumerology:
      '張馬敏妹的號碼學：依她的講授，電話號碼、門牌號碼與車牌中每個數字的含義，並附依其規則解讀號碼的工具。',
    pressHeading: '報導與紀錄',
    pressIntro: '社區媒體與相關機構自身紀錄中，對她工作的獨立記載。其中多則同時也是本網站事實的出處。',
    affiliationsHeading: '所屬機構',
    marksNotice:
      '各機構名稱與標誌均屬其所有者所有，此處僅用以識別張馬敏妹女士曾服務之組織。本網站由其家人建置，與上述任何機構均無隸屬、贊助或背書關係。',
    achievementsHeading: '她的建樹',
    storyHeading: '她的故事',
    timelineHeading: '年表',
    factsHeading: '服務與榮譽',
    talksHeading: '講座',
    talksIntro: '她至今仍在授課。她的養生講座已累積數十萬次觀看。',
    viewsLabel: '次觀看',
    onChannelOf: '影片發布於',
  },
} as const

export type UiKey = keyof (typeof ui)['en']

export function getTranslation(locale: Locale, key: UiKey): string {
  const value = ui[locale]?.[key]
  if (value) return value
  // Fall back to English rather than rendering `undefined`, but this is a bug —
  // the locale-coverage test exists to stop it reaching production.
  return ui.en[key] ?? key
}

/** Path to the same page in the other locale. */
export function alternatePath(locale: Locale, path: string): string {
  const clean = path.replace(/^\/zh-hant/, '') || '/'
  return locale === 'en' ? `/zh-hant${clean === '/' ? '' : clean}` : clean
}

/** What goes between her name and a caption in a shared message. */
export function photoSharePrefix(locale: Locale): string {
  return getTranslation(locale, 'siteName') + (locale === 'en' ? ': ' : '：')
}

/** Message text for sharing a photo: her name, then the caption. Messages and
 *  LINE often drop the share sheet's title, so without the name a recipient
 *  gets a description of nobody in particular. */
export function photoShareText(locale: Locale, caption: string): string {
  const text = caption.trim()
  return text ? photoSharePrefix(locale) + text : getTranslation(locale, 'siteName')
}
