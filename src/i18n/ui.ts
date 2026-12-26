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
    analyticsNote: 'This site uses Google Analytics to count visits.',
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
    share: 'Share',
    sharePhoto: 'Share this photo',
    linkCopied: 'Link copied',
    mediaHeading: 'Her pages',
    textSmaller: 'Smaller text',
    textLarger: 'Larger text',
    textSmallerShort: 'A−',
    textLargerShort: 'A+',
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
    navNotes: 'Notes',
    notesTitle: 'Notes from friends',
    descNotes: "Notes to Min Mey Chang from her friends, former students and their families.",
    notesInvite: 'Write a note to Min Mey. The family reads every note before it appears here.',
    notesEmpty: 'No notes yet. Be the first to write one.',
    notesFormHeading: 'Write a note',
    notesName: "Your name (as you'd like it shown)",
    notesRelation: 'How you know her',
    notesMessage: 'Your note',
    notesPhoto: 'A photo (optional)',
    notesConsent: 'I agree this note may be shown on this site',
    notesRemoval: 'This is a request to remove a note I wrote',
    notesRemovalToggle: 'Need a note you wrote taken down?',
    notesSend: 'Send',
    notesThanks: 'Thank you. Your note will appear after the family reads it.',
    notesError: 'Your note could not be sent. Please try again in a moment.',
    notesPhotoRefused: "This photo can't be used. Please choose another one.",
    notesMissing: 'Please fill in this part.',
    notesTooLong: 'Your note is too long. Please shorten it.',
    notesPrivacy:
      "We keep your name, note and photo only to show them here. Only the family sees them before they're posted. To ask for a note to be removed, open “Need a note you wrote taken down?” above the Send button.",
    notesHomeLink: 'Notes from friends: write a note to Min Mey',
    notesHoneypot: 'Leave this empty',
    notesPhotoAlt: "'s photo",
    notesReplyLabel: 'Reply from the family',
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
    numerologyRule2: 'A 7, 8 or 9 as the first digit has its own meaning. Anywhere else, 7 reads as 1, 8 as 2 and 9 as 3.',
    numerologyRule3: 'A double 3 or a double 6 counts only when the two digits sit side by side.',
    numerologyRule4: 'A 0 multiplies the digit before it. A 0 between two digits also means a pause. A 0 at the start has nothing to multiply, so it is skipped.',
    numerologyRulesNote:
      'Her slides give the meanings. These rules for putting them together are written down by her family, as they understand her teaching.',
    numerologyReaderHeading: 'Read a number',
    numerologyReaderLabel: 'Phone number, house number or license plate',
    numerologyReaderButton: 'Read it',
    numerologyReaderEmpty: 'Type a number with at least one digit from 1 to 9.',
    numerologyReaderFirst: 'First digit',
    numerologyReadsAs: 'Reads as {n}',
    // "At a glance": a 7, 8 or 9 after the first digit takes 1, 2 or 3's meaning.
    numerologySummaryAs: '(as {n})',
    numerologyStrengthens: 'Multiplies the {n} before it',
    numerologyReaderPairs: 'Side by side in the number you typed',
    numerologyReaderPrivacy: 'The reading happens on this page. The number is not sent or saved anywhere.',
    numerologyExamplesHeading: 'Two examples',
    numerologyExamplesIntro: 'Each one is read with the rules above, digit by digit, the same way the reader below works.',
    numerologyCustomsHeading: 'Background: common Chinese number customs',
    numerologyCustomsIntro:
      'This section is not part of her teaching. It sums up widely held customs about digits, with sources, so you can see where her reading agrees with them and where it differs.',
    // Public reference page (/numerology). None of the method: see
    // src/features/numerology/Reference.astro.
    numerologyReferenceIntro:
      "Min Mey Chang's way of reading meaning in everyday numbers, which she shared in free talks.",
    numerologyAboutHeading: 'What it is',
    numerologyAboutText:
      'Numerology (號碼學) was her way of reading the digits people live with every day: a phone number, a house number, a license plate. In her reading, each digit carries a meaning, and where it falls in the number matters too. She gave talks on it, free of charge, with slides in Chinese and in English.',
    numerologyPhilosophyHeading: "Why the method isn't written here",
    numerologyPhilosophyText:
      'She did not think a page of rules was the right way to pass it on. A reading depends on the person and the number in front of you, so she believed it had to be talked through, one person to another, with room for questions. This page describes her number reading without setting out how it works.',
    numerologyPhilosophyNote: 'This is how her family describes her view.',
    numerologyHistoryHeading: 'Number reading in Chinese culture',
    numerologyHistory1:
      'Reading meaning into numbers has a long history in Chinese culture. Much everyday number lore comes from sound: four (四, sì) sounds like death (死, sǐ), and eight (八, bā) sounds like prosper (發, fā). Economists have measured the effect on house prices where many buyers are Chinese.',
    numerologyHistory2:
      'Older traditions used the hand itself as a counting board: diviners step a thumb across the finger joints to count out a reading, a practice historians call hand mnemonics. Today there are also systems for reading phone numbers and license plates, mostly sold as paid readings; we found no independent history of them.',
    numerologyHistory3:
      'Her number reading shares some features with these traditions, but it matches none of them, and we have no evidence she learned from any of them. We have found no published source for her method.',
    numerologyCustomsPublicIntro:
      'Widely held customs about digits, with sources. These are general Chinese customs, not her teaching.',
    numerologyLinksHeading: 'Further reading',
    numerologyLinksIntro:
      'Background on number reading in Chinese culture. None of these is a source for her method.',
    numerologyTalksLink: 'Her talks',
    numerologyTalksAbout: 'Her talks, and the coverage that names her.',
    // Hidden page (/numbers): passphrase screen and design fixes.
    numerologyJump: 'Read your own number',
    numerologySummaryHeading: 'At a glance',
    numerologyFullToggle: 'Every digit in full',
    numerologyPairingBefore: 'Except as the first digit, 7 reads as 1, 8 as 2 and 9 as 3, so each pair shares a card. As the first digit, each of the three has its own meaning: see ',
    numerologyPairingLink: 'As the first digit',
    numerologyPairingAfter: '.',
    numerologyReadAnother: 'Read another number',
    gatePrompt: 'Her family shares this page privately. Enter the passphrase to continue.',
    gateLabel: 'Passphrase',
    gateButton: 'Open',
    gateError: "That isn't the passphrase. Please try again.",
    themeToggle: 'Switch between light and dark',
    darkMode: 'Switch to dark mode',
    lightMode: 'Switch to light mode',
    homeIntro:
      'Educator, community leader and cultural advocate in Arcadia, California. Published by her family.',
    leadColon: ': ',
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
      'Min Mey Chang\'s number reading (號碼學): what it is, why she taught it in person, and its background in Chinese culture.',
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
    talkKeyPoints: 'Key points',
    talkWatchFrom: 'Watch from',
  },
  'zh-hant': {
    siteName: '張馬敏妹',
    siteTagline: '四十餘年來致力於教育、文化傳承與社區服務，深耕加州亞凱迪亞。',
    skipToContent: '跳至主要內容',
    publishedBy: '家人製作',
    analyticsNote: '本網站使用 Google Analytics 統計造訪人次。',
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
    share: '分享',
    sharePhoto: '分享這張照片',
    linkCopied: '已複製連結',
    mediaHeading: '她的社群網站',
    textSmaller: '縮小字級',
    textLarger: '放大字級',
    textSmallerShort: '字小',
    textLargerShort: '字大',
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
    navNotes: '留言',
    notesTitle: '親友的話',
    descNotes: '親友、學生與家長寫給張馬敏妹校長的話。',
    notesInvite: '寫幾句話給張校長。每則留言都會先由家人看過，再刊登在這裡。',
    notesEmpty: '目前還沒有留言，歡迎留下第一則。',
    notesFormHeading: '留言給張校長',
    notesName: '您的名字（將顯示在留言旁）',
    notesRelation: '您和張校長的關係',
    notesMessage: '留言內容',
    notesPhoto: '照片（可不附）',
    notesConsent: '我同意這則留言刊登在本網站',
    notesRemoval: '我要請求刪除先前寫的留言',
    notesRemovalToggle: '需要刪除您先前寫的留言嗎？',
    notesSend: '送出',
    notesThanks: '謝謝您！家人看過後，您的留言就會刊登。',
    notesError: '留言未能送出，請稍後再試。',
    notesPhotoRefused: '照片無法使用，請改選另一張。',
    notesMissing: '請填寫這一欄。',
    notesTooLong: '留言太長了，請刪減一些。',
    notesPrivacy:
      '您的名字、留言與照片只用於刊登在本網站，刊登前只有家人會看到。若要請求刪除留言，請點選「送出」上方的「需要刪除您先前寫的留言嗎？」。',
    notesHomeLink: '親友的話：寫幾句話給張校長',
    notesHoneypot: '請留空',
    notesPhotoAlt: '的照片',
    notesReplyLabel: '家人的回覆',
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
    numerologyRule4: '0 為倍數，加強前一個數字；0 夾在兩個數字之間時，也表示停頓。號碼開頭的 0 前面沒有數字可加強，因此略過不計。',
    numerologyRulesNote: '各數字的含義出自她的投影片；以下的組合規則，則由家人依其講授整理而成。',
    numerologyReaderHeading: '解讀號碼',
    numerologyReaderLabel: '電話號碼、門牌號碼或車牌',
    numerologyReaderButton: '解讀',
    numerologyReaderEmpty: '請輸入至少含一個 1 至 9 數字的號碼。',
    numerologyReaderFirst: '開頭數字',
    numerologyReadsAs: '同 {n}',
    numerologySummaryAs: '（同 {n}）',
    numerologyStrengthens: '加強前一個數字 {n}',
    numerologyReaderPairs: '您輸入的號碼中相鄰的數字',
    numerologyReaderPrivacy: '解讀只在本頁進行，號碼不會傳送或儲存到任何地方。',
    numerologyExamplesHeading: '兩個例子',
    numerologyExamplesIntro: '以下兩例均依上述規則逐一解讀每個數字，與下方解讀工具的做法相同。',
    numerologyCustomsHeading: '背景：常見的華人數字習俗',
    numerologyCustomsIntro: '本節並非她的講授內容，而是整理一般常見的數字習俗並附出處，方便對照她的解讀與習俗的異同。',
    numerologyReferenceIntro: '張馬敏妹解讀日常數字含義的方法，她曾以免費講座與大家分享。',
    numerologyAboutHeading: '號碼學是什麼',
    numerologyAboutText:
      '號碼學是張馬敏妹解讀日常數字的方法，例如電話號碼、門牌號碼與車牌。在她的解讀中，每個數字各有含義，數字所在的位置也有講究。她曾舉辦免費講座介紹號碼學，投影片備有中文與英文兩種版本。',
    numerologyPhilosophyHeading: '為何本頁不寫出方法',
    numerologyPhilosophyText:
      '張馬敏妹認為，號碼學不宜只靠一頁規則傳授。解讀要看眼前的人與號碼，因此必須面對面逐步講解，並讓對方隨時提問。本頁只介紹她的號碼學，不說明解讀方法。',
    numerologyPhilosophyNote: '以上是家人對她想法的說明。',
    numerologyHistoryHeading: '華人文化中的數字解讀',
    numerologyHistory1:
      '為數字賦予含義，在華人文化中由來已久。許多日常的數字習俗源自讀音：「四」音近「死」，「八」音近「發」。經濟學者也曾在華人買家眾多的地區，量測到這些數字對房價的影響。',
    numerologyHistory2:
      '較古老的傳統以手掌本身作為計算盤：命理師以拇指在手指關節間依序點算，史學者稱之為「掌訣」。如今也有解讀電話號碼與車牌的各種系統，多半以收費解讀的形式販售；我們未找到關於這些系統的獨立史料。',
    numerologyHistory3:
      '張馬敏妹的號碼學與這些傳統有若干相似之處，但與其中任何一種都不相符，也沒有證據顯示她曾師承其中任何一種。我們未找到她這套方法的任何出版來源。',
    numerologyCustomsPublicIntro: '以下整理一般常見的數字習俗並附出處。這些是華人普遍的習俗，並非她的講授內容。',
    numerologyLinksHeading: '延伸閱讀',
    numerologyLinksIntro: '以下為華人數字解讀的背景資料，均非她這套方法的出處。',
    numerologyTalksLink: '她的講座',
    numerologyTalksAbout: '她的講座，以及提及她的報導。',
    numerologyJump: '解讀您自己的號碼',
    numerologySummaryHeading: '摘要',
    numerologyFullToggle: '每個數字的完整含義',
    numerologyPairingBefore: '除了作為開頭的數字以外，7 視同 1，8 視同 2，9 視同 3，所以每一組共用一張卡片。7、8、9 在開頭時各有含義，請見',
    numerologyPairingLink: '「作為開頭的數字」',
    numerologyPairingAfter: '。',
    numerologyReadAnother: '解讀另一個號碼',
    gatePrompt: '本頁由家人私下分享，請輸入密碼後繼續。',
    gateLabel: '密碼',
    gateButton: '開啟',
    gateError: '密碼不正確，請再試一次。',
    themeToggle: '切換深淺色',
    darkMode: '切換為深色模式',
    lightMode: '切換為淺色模式',
    homeIntro: '加州亞凱迪亞的教育家、社區領袖與文化推廣者。本網站由家人製作。',
    leadColon: '：',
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
      '張馬敏妹的號碼學：它是什麼、她為何堅持當面講解，以及它在華人文化中的背景。',
    pressHeading: '報導與紀錄',
    pressIntro: '社區媒體與相關機構自身紀錄中，對她工作的獨立記載。其中多則同時也是本網站事實的出處。',
    affiliationsHeading: '所屬機構',
    marksNotice:
      '各機構名稱與標誌均屬其所有者所有，此處僅用以識別張馬敏妹女士曾服務之組織。本網站由其家人製作，與上述任何機構均無隸屬、贊助或背書關係。',
    achievementsHeading: '她的建樹',
    storyHeading: '她的故事',
    timelineHeading: '年表',
    factsHeading: '服務與榮譽',
    talksHeading: '講座',
    talksIntro: '她至今仍在授課。她的養生講座已累積數十萬次觀看。',
    viewsLabel: '次觀看',
    onChannelOf: '影片發布於',
    talkKeyPoints: '重點',
    talkWatchFrom: '從此處開始觀看',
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
