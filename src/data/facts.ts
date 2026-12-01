// Single source of truth for every factual claim the site makes.
//
// RULE: nothing with status 'unverified' may render. This exists because the
// sibling project shengchangmd shipped an invented Chinese name, an invented
// insurance list and a fabricated Google Maps URL — all of which typechecked
// and built cleanly.
//
//   'confirmed'  — primary source on file; `source` names it
//   'family'     — stated directly by Min Mey Chang or Sheng Chang; `source` dates it
//   'unverified' — drafted but unchecked. DOES NOT RENDER.
//
// ---------------------------------------------------------------------------
// WHY UNVERIFIED CLAIMS ARE NOT IN THIS FILE
//
// This repository is PUBLIC. Unverified claims are drafted assertions about a
// living private person who has not yet reviewed them — and the `noindex` gate
// only covers the rendered site, not the repo, which GitHub indexes and serves
// publicly. Keeping them here would publish exactly the material the review
// gate exists to withhold.
//
// They live in `facts.pending.ts`, which is gitignored. The loader below treats
// a missing pending file as "nothing pending", so the build works for anyone
// who clones this repo without it.
// ---------------------------------------------------------------------------

export type FactStatus = 'confirmed' | 'family' | 'unverified'

export type Fact = {
  id: string
  en: string
  zhHant: string
  status: FactStatus
  /** URL of the primary source, or "confirmed by MMC, YYYY-MM-DD". */
  source?: string
  note?: string
}

/** Verified claims. Safe to render, safe to publish. */
export const confirmedFacts: Fact[] = [
  {
    id: 'chinese-name',
    en: 'Chang Ma Min-Mey',
    zhHant: '張馬敏妹',
    status: 'family',
    source: 'confirmed by James Chang (son), 2026-08-05',
    note: 'Four-character 冠夫姓 form: husband\'s surname 張 + her maiden surname 馬 + given name 敏妹. The 馬 is not recoverable from the anglicized "Min Mey Chang", which is why this could never have been searched out or guessed.',
  },
  {
    id: 'aca-founded',
    en: 'Co-founded the Arcadia Chinese Association with Dr. Sheng Chang in 1982.',
    zhHant: '1982年與夫婿張勝雄醫師共同創辦亞凱迪亞華人協會。',
    status: 'confirmed',
    source: 'The association\'s own 40th-anniversary yearbook (2022) gives 1982 ("回想四十年前是1982年") and, in a former president\'s history, names both: "由張勝雄醫師及夫人張馬敏妹女士在 Baldwin Stocker 小學，由放演一些……中國影片開始" — https://arcadiachineseassociation.org/wp-content/uploads/2022/10/ACA_2022_final_LR.pdf#page=28. Agrees with the family\'s account (2026-08-05; reaffirmed 2026-11-23).',
    note: 'The ACA site advertised a "38th Annual Gala" in Feb 2021, which would imply 1983. The family says 1982; gala counts commonly lag founding by a year. Going with 1982.',
  },
  {
    id: 'chinese-school-founded',
    en: 'Founded the Arcadia Chinese School in 1981 and served as its principal for more than thirty years.',
    zhHant: '1981年創辦亞凱迪亞中文學校，擔任校長逾三十年。',
    status: 'confirmed',
    note: 'The year was 1982 until 2026-11-23, when James Chang ruled for 1981, the year the Center for Applied Linguistics directory gives ("Arcadia Chinese School was established in 1981"). The Arcadia Chinese Association stays 1982, so the school came first.',
    source:
      'Founding year 1981 and the principalship: the Center for Applied Linguistics heritage-language directory, "Arcadia Chinese School was established in 1981" and "Name: Min Mey Chang, Title: Principal" — https://webapp.cal.org/Heritage/ProfileDetails.aspx?id=312 (the family adopted 1981, 2026-11-23). Tenure from the family, 2026-08-05. The principalship is independently attested by Merit Times 人間通訊社: "並曾任亞凱迪亞市中華學校校長" — https://www.lnanews.com/news/150416',
  },
  {
    id: 'afternoon-classes',
    en: 'A trailblazer among Chinese schools, she established the school\'s afternoon classes and its summer and extracurricular programs.',
    zhHant: '她在中文學校教育上勇於開創，率先設立該校的課後中文班、暑期班與課外活動課程。',
    status: 'family',
    source: 'Confirmed by James Chang (son), 2026-08-05. Summer programs added 2026-08-20 from the family\'s written biography ("afternoon classes and summer programs for Chinese language and cultural education"), and independently described in an undated newspaper profile of the school — see the archive item school-profile.',
    note: 'Reworded 2026-08-05 at the family\'s request. Previously read "the first of their kind in the country" — an unverifiable nationwide superlative, and the only claim on the site a stranger could arrive to correct. What she established is concrete and family-attested; "trailblazer" characterizes rather than asserts a record. NOTE FOR WHOEVER REVISITS THIS: a clipping supplied 2026-08-20 does make the nationwide claim — 「這是張校長在全美的首創」, "Principal Chang\'s first in the nation" — for the after-school classes. That is the school\'s own profile placed in a newspaper, so it is the same claim in a louder voice, not independent corroboration. It has NOT been reintroduced. Do not treat a promotional profile as a source for a national first.',
  },
  {
    id: 'students-taught',
    en: 'Over thirty years the school educated thousands of students, who have gone on to professions of every kind and have children of their own.',
    zhHant: '三十年間，學校培育數千名學生，如今遍布各行各業，並各自成家。',
    status: 'family',
    source: 'confirmed by James Chang (son), 2026-08-05',
  },
  {
    id: 'ausd-relationship',
    en: 'Built a working relationship with the Arcadia Unified School District, resolving many issues affecting students.',
    zhHant: '與亞凱迪亞聯合學區建立良好關係，為學生解決許多問題。',
    status: 'family',
    source: 'confirmed by James Chang (son), 2026-08-05',
  },
  {
    id: 'i20',
    en: 'Persuaded the Arcadia Unified School District to approve I-20 forms, so students could remain in the United States to continue their studies.',
    zhHant: '說服亞凱迪亞聯合學區核准 I-20 入學許可，使學生得以留在美國繼續就學。',
    status: 'family',
    source: 'confirmed by James Chang (son), 2026-08-05',
    note: 'An I-20 is the form a school issues so a student can obtain or maintain F-1 status. This was the bracketed blank in the original draft and is arguably the most concrete institutional achievement in her record. Dated to the 1980s by the family, 2026-08-05; exact year still open.',
  },
  {
    // id kept from when this was "the Chinese Teacher Association": the
    // Institutions row and the delegations figure's history both point here.
    id: 'teachers-association',
    en: 'President of the Southern California Council of Chinese Schools in 1985–86, after serving as its vice president and treasurer in 1984–85.',
    zhHant: '1985至1986年度任南加州中文學校聯合會會長；此前於1984至1985年度任該會副會長兼財務。',
    status: 'confirmed',
    source: 'The council\'s own roll of past boards (PDF, 2014): "84-85 九 符慕美枝 張馬敏妹 顏昌智 (兼) 張馬敏妹" under 年度/屆次/會長/副會長/秘書/財務, and "85-86 十 張馬敏妹 …" — https://s3.amazonaws.com/scccs.net/Intro/38th/Board_List_38th.pdf. The organization\'s name, in both languages, is printed on its own Certificate of Appreciation to her dated April 30, 2006: "南加州中文學校聯合會 / SOUTHERN CALIFORNIA COUNCIL OF CHINESE SCHOOLS" — archive item sccs-certificate-2006.',
    note: 'YEARS RESOLVED 2026-11-23 from the roster, which the family adopted that day. Until then the copy read "president in 1986, a post she held for two years", from family testimony (James Chang 2026-08-05, the written biography 2026-08-20, and the year 1986 from Min Mey Chang via James 2026-09-12). The roster shows one presidential term, 1985–86, after a year as vice president and treasurer, so the two remembered years were most likely those two board years. NAME RESOLVED 2026-09-12: first supplied as "the Chinese Teacher Association", then as "the Southern California Chinese school association"; the 2006 certificate prints the registered name, and a 1990s AAUW clipping (archive item aauw-features-chinese-leader-clipping) uses the same English name and calls her the council\'s ADVISOR, consistent with an advisory role after her presidency. The three educational delegations moved to their own fact, ausd-delegations, on 2026-09-12.',
  },
  {
    id: 'ausd-delegations',
    en: 'Led three delegations of Arcadia Unified School District educators — including the superintendent, school board members and principals — to Taiwan, Hong Kong and China, to deepen their understanding of Chinese language, culture and education.',
    zhHant:
      '三度率領亞凱迪亞聯合學區教育人員赴臺灣、香港與中國參訪，成員包括學區總監、教育委員及校長，增進其對中華語言、文化與教育的了解。',
    status: 'family',
    source: 'Three visits to Taiwan and China confirmed by James Chang (son), 2026-08-05, and in the family\'s written biography, 2026-08-20. Hong Kong, the superintendent and principals, and the Arcadia Unified School District as the educators\' district, stated by Min Mey Chang, relayed by James Chang, 2026-09-12: "I brought the K-12 school educators including superintendent, board member and school principal to visit Taiwan, Hong Kong and China."',
    note: 'Previously folded into teachers-association, where the Institutions list hid it — so from 2026-08-05 to 2026-09-12 the delegations rendered only as a figure and in the Story, never in the achievements list. The count of three predates the 2026-09-12 account, which did not restate it; it has not been contradicted. Years still open. The superintendent is not named. 學區總監 is the usual Taiwanese-American rendering of a school district superintendent. Archive item delegations shows one of the visits.',
  },
  {
    id: 'capta-president',
    en: 'President of the Chinese American Parents and Teachers Association of Southern California, installed in 1989.',
    zhHant: '1989年就任南加州華裔家長教師協會會長。',
    status: 'confirmed',
    source: 'Sierra Madre News, March 2, 1989, "Min May Chang becomes Chinese American PTA prexy": "Min Mey Chang was installed as president of the Chinese American Parents and Teachers Association of Southern California" — archive item pta-prexy-clipping-1989. Also in the AAUW clipping, archive item aauw-features-chinese-leader-clipping.',
    note: 'The family says she was president TWICE (Min Mey Chang, relayed by James Chang, 2026-09-12). Only the 1989 term is documented and the other year is unknown, so at the family\'s direction the site records one term. Add the second when its year turns up. The clipping describes a 400-member organization founded about ten years earlier; a podium banner in archive item capta-podium reads "C.A.P.T.A. Founded 1979". Chinese name from the banner in archive item capta-parent-training-session, which reads 南加州華裔家長教師協 before the photo\'s edge cuts off the last character; 協會 is the completion. The clipping\'s headline misspells her name "Min May"; its body spells it correctly.',
  },
  {
    id: 'culture-festivals',
    en: 'With the Arcadia Chinese Association, organized two-day Chinese cultural festivals at the Los Angeles County Arboretum in Arcadia in 1987 and at the Huntington Library and Gardens in 1988.',
    zhHant:
      '與亞凱迪亞華人協會先後於1987年在位於亞凱迪亞的洛杉磯郡植物園、1988年在杭廷頓圖書館與花園，主辦為期兩天的中華文化活動節。',
    status: 'family',
    source: 'Stated by Min Mey Chang, relayed by James Chang (son), 2026-09-12: "I held a two-day Chinese culture activities festival in Huntington library botanical garden in 1988. Also in 1987 in the county arboretum garden." Both two days, and both under the Arcadia Chinese Association, confirmed by James Chang the same day.',
    note: 'Not the same claim as the calligraphy fact: that one is her performing at Lunar New Year events held by these gardens; this is her organizing a festival there. No program, flyer or press found yet. The festival\'s own name is not known, so "Chinese cultural festival" / 中華文化活動節 describes it rather than naming it.',
  },
  {
    id: 'pta-golden-apple',
    en: 'Active in Arcadia Unified School District parent and school activities, and received the district\'s Golden Apple Award in 1988 for her contributions.',
    zhHant: '積極參與亞凱迪亞聯合學區的家長與學校活動，並於1988年獲頒該學區金蘋果獎。',
    status: 'confirmed',
    source: 'Two clippings in the archive, both naming the award and dating it to 1988: the AAUW clipping, "Awarded the Arcadia Unified School District\'s Golden Apple award in 1988 for her \'tireless energy, ability to involve others, organizational efforts and material donations which have had a major impact on the quality of schools and community\'" — archive item aauw-features-chinese-leader-clipping; and Sierra Madre News, March 2, 1989, "Arcadia Unified School District presented Chang with the Golden Apple Award last year" — archive item pta-prexy-clipping-1989.',
    note: 'First recorded 2026-08-05 on the family\'s word, with no year. YEAR RESOLVED 2026-09-12. It had been open since 2026-08-05, while both clippings that settle it were already sitting in the archive — they were captioned, but never read back against this fact. The certificate itself is still not scanned. The AAUW clipping\'s citation is the only published description of why she received it.',
  },
  {
    id: 'school-board-1995',
    en: 'Ran for the Arcadia Unified School District Board of Education in April 1995, one of five candidates for three seats.',
    zhHant: '1995年4月參選亞凱迪亞聯合學區教育委員，為五名候選人角逐三席之一。',
    status: 'confirmed',
    source: 'Arcadia Public Library newspaper index (Arcadia History Collection): Sierra Madre News, 1995-03-23, "Five candidates are running for three Arcadia School Board seats: Maryann Gibson; Mike Lamb; Min Mey Chang; John Wuo; and John McLain" — https://arcadiahistory.andornot.net/en/permalink/newspaper4510; Pasadena Star-News, 1995-04-13, "First time school board candidate Min Mey Chang is profiled" — https://arcadiahistory.andornot.net/en/permalink/newspaper4531. The family agreed to its inclusion, 2026-11-23.',
    note: 'She was not elected (Pasadena Star-News, 1995-04-20 — https://arcadiahistory.andornot.net/en/permalink/newspaper4517). The copy states the run and the field, not the result; James can add it if the family wants it said.',
  },
  {
    id: 'shih-chien',
    en: 'President of the Shih Chien University Alumni Association of Southern California in 2016–17, and President of the North America association.',
    zhHant:
      '2016至2017年任實踐大學南加州校友會會長，並任北美總會長。',
    status: 'confirmed',
    source:
      'Southern California chapter presidency 2016-17: Taiwanese American Archives, "Shih Chien University Alumni Association of Southern California 實踐大學南加州校友會", listing "2016-17 會長 張馬敏妹 Minmey Chang" — https://taiwaneseamericanhistory.org/shih-chien-university-alumni-association-of-southern-california/ | North America presidency: 大紀元/Epoch Times, 2024-07-03, naming her 北美總會長張馬敏妹 at the Northern California chapter handover — https://sf.epochtimes.com/2024/07/03/30561.html',
    note: 'CORRECTED. The draft said "national association"; the sources say 北美總會 — North America, not one country. Also note the archive renders her English name as one word, "Minmey Chang".',
  },
  {
    id: 'blia',
    en: "Founding President of the Arcadia chapter of Buddha's Light International Association, established in 1994 at a ceremony led by Venerable Master Hsing Yun, and later supervisor for the Los Angeles association.",
    zhHant:
      '國際佛光會亞凱迪亞分會創會會長。該分會於1994年由開山祖師星雲大師親臨主持成立，她其後出任洛杉磯協會督導。',
    status: 'confirmed',
    source:
      'BLIA Los Angeles, 2024-09-22: "亞市分會是在1994年由開山祖師星雲大師親臨佈達主持成立儀式… 創會會長張馬敏妹督導" — https://la.blia.org/2024/09/22/092224/ | Also Merit Times 人間通訊社: "張馬敏妹為國際佛光會洛杉磯協會亞市分會創會會長" — https://www.lnanews.com/news/150416',
    note: 'RESOLVED the founding year: 1994, and the ceremony was led by 星雲大師 himself. 督導 was the right guess for the supervisor title. The 2024 chapter election was held at their home.',
  },
  {
    id: 'hsi-lai-member',
    en: 'A member of Hsi Lai Temple in Hacienda Heights, where she volunteers.',
    zhHant: '她是位於哈仙達崗的西來寺信眾，並在寺中擔任志工。',
    status: 'family',
    source: 'stated by James Chang (son), 2026-11-23',
    note: '信眾 rather than 會員: a member of the temple community, not a club membership. The chapter she founded is the blia fact.',
  },
  {
    id: 'historymakers-lifetime-achievement',
    en: 'With her husband, Dr. Sheng Chang, received the Dr. Dan S. Louie Jr. Lifetime Achievement Award from the Chinese American Museum in Los Angeles, at its 30th Annual Historymakers Awards Gala in 2026.',
    zhHant:
      '2026年與夫婿張勝雄醫師共同獲頒洛杉磯華美博物館「呂國芳博士終身成就獎」，於該館第30屆歷史締造者頒獎典禮受獎。',
    status: 'confirmed',
    source:
      'Sing Tao Daily 星島日報, 2026-09-12: "張勝雄醫生與夫人張馬敏妹獲頒「呂國芳博士終身成就獎」" — https://www.singtaousa.com/2026/09/12/news/usa/chinese-american-museum-honors/ | World Journal 世界日報, 2026-09-16: "本屆「呂國芳博士終身成就獎」由醫師張勝雄與妻子張馬敏妹獲得" — https://www.worldjournal.com/wj/story/121359/9757656 | Date, venue and theme from the museum\'s own event page: Saturday, September 26, 2026, The Westin Bonaventure Hotel and Suites, "Vanguards, Voices, and Visionaries" — https://camla.org/30th-annual-historymakers-awards-gala/ | The award itself, engraved "Dr. Sheng & Mrs. Min Mey Chang", and the stage screen naming both of them under it — photographed at the gala, archive items historymakers-2026-*.',
    note: 'The gala photographs were sent by the family on 2026-09-28, two days after the event. In the archive (items historymakers-2026-*), guests other than the two honorees are deliberately not named. A JOINT award — the only one on this site she shares with her husband, which is why the copy leads with him. The Chinese name follows both 2026 articles (終身); the museum\'s own 2018 Chinese page writes it 呂國芳博士終生成就獎 (終生). Both are standard; the newer and doubly attested form wins. At the pre-gala press conference, which she missed because she was traveling, Dr. Chang said of her: 「她做得比我更多，更配得這個獎」 (World Journal). The same articles date his election as Arcadia\'s first Asian American council member to 1994 — see sheng-chang-mayor. Two videos from the gala are on her channel since 2026-10-15 and listed in videos.ts (historymakers-2026-gala, historymakers-2026-honoree-video).',
  },
  {
    id: 'reflexology',
    en: 'A believer in reflexology, she publishes talks on the benefits, principles and application of massage, which have reached more than 830,000 viewers.',
    zhHant:
      '深信足部反射療法，並發表關於按摩功效、原理與應用的講座，觀看人次已逾八十三萬。',
    status: 'family',
    source: 'confirmed by James Chang (son), 2026-08-05',
    note: 'This is the subject of the 833,538-view lecture. Described by the family as a podcast; in practice the material is published as video. Wording on the site says "talks" to cover both.',
  },
  {
    id: 'calligraphy',
    en: 'Each Lunar New Year she volunteers her calligraphy. At the invitation of the Huntington Library in San Marino, the Los Angeles County Arboretum in Arcadia and Hsi Lai Temple in Hacienda Heights, she goes and writes calligraphy in front of visitors and gives the pieces to them.',
    zhHant:
      '每逢農曆新年，她皆應杭廷頓圖書館（聖瑪利諾）、洛杉磯郡植物園（亞凱迪亞）及西來寺（哈仙達崗）之邀擔任志工，當場揮毫，並將作品贈送給來訪民眾。',
    status: 'family',
    source:
      'confirmed by James Chang (son), 2026-08-05; volunteering, the invitations, the yearly cadence and giving the pieces away stated by James Chang, 2026-11-22',
    note: 'Three photographs of her writing calligraphy are on the Calligraphy page (archive.ts, category calligraphy); the two exhibition photos stay in the archive. The zh-Hant places go in parentheses rather than stacked in front of each name, which would read as part of it.',
  },
  {
    id: 'sheng-chang-mayor',
    en: 'Her husband, Dr. Sheng Chang, served two terms on the Arcadia City Council, 1994–98 and 2000–04, and was mayor in 2003, the city\'s centennial year.',
    zhHant:
      '夫婿張勝雄醫師曾任兩屆亞凱迪亞市議員（1994至1998年、2000至2004年），並於2003年亞凱迪亞建市百週年之際擔任市長。',
    status: 'confirmed',
    source:
      'Council election in 1994: World Journal 世界日報, 2026-09-16, "1994年成為亞凱迪亞首位亞裔市議員" — https://www.worldjournal.com/wj/story/121359/9757656 — and Sing Tao Daily 星島日報, 2026-09-12 — https://www.singtaousa.com/2026/09/12/news/usa/chinese-american-museum-honors/ | Mayor: Merit Times 人間通訊社 headline "洛杉磯亞市前市長張勝雄" — https://www.lnanews.com/news/150416 — and an AMTV broadcast titling him 亞凱迪亞前市長, 2022 — https://youtu.be/cqdyWDGSTnw | Term years and 2003: Arcadia Weekly, via the Arcadia Public Library\'s Arcadia History Collection — first Chinese-American council member in 1994, https://arcadiahistory.andornot.net/en/permalink/newspaper31226 — first Chinese-American mayor, https://arcadiahistory.andornot.net/en/permalink/newspaper31744 — and the Chamber of Commerce plaques stating both terms and the April–July 2003 mayoralty, also recorded at life.shengchangmd.com (Recognition page).',
    note: 'CORRECTED 2026-09-28. This fact used to say he was "Mayor of Arcadia for two terms — eight years", taken from Merit Times ("張勝雄曾任亞凱迪亞市市長兩任8年"). That was wrong. The two terms and eight years were his COUNCIL service; he was mayor in 2003 only, the rotating mayoralty Arcadia gives council members. His own site had the correct record all along; the earlier note here claiming shengchangmd.com omitted the mayorship was never checked against it. The id is kept so links and references do not break. The Arcadia archive returns HTTP 403 to every scripted fetch tried on 2026-09-28, so the two permalinks were not re-read from here. Do NOT link that archive\'s search results for his name; shengchangmd\'s About page records why (owner decision, 2026-08-05). Included because much of her civic work happened alongside his: she was co-founding associations and running a school while he served on the council. RE-POINTED 2026-11-30: the term-years citation used to be "shengchangmd.com About page"; that page is being slimmed now that his civic history lives on his own site, life.shengchangmd.com, so the citation names the Arcadia Weekly permalinks directly. Both permalinks were read in a real browser on 2026-11-30 (scripted fetches still get 403).',
  },
  {
    id: 'arcadia-beautiful',
    en: 'The City of Arcadia twice honored the garden she made at their home: the Anita Baldwin Award in 1982, and the Mayor\'s Award in 1984, both under the Arcadia Beautiful Award.',
    zhHant:
      '她親手打理的家園庭院兩度獲亞凱迪亞市表彰：1982年獲安妮塔・鮑德溫獎，1984年獲市長獎，皆屬「亞凱迪亞美化獎」。',
    status: 'confirmed',
    source:
      'The two framed certificates themselves, photographed by the family 2026-08-05. 1982: category "The Anita Baldwin Award", Mayor Donald D. Pellegrino. 1984: category "Mayor\'s Award", Mayor David S. Hannah. Both signed by the chairs of the Arcadia Beautiful Commission and Arcadia Beautiful Awards. Scans in public/archive/.',
    note: 'Two details worth knowing. (1) The 1982 certificate spells the surname "Cheng"; the 1984 one spells it "Chang". The family confirms Chang is correct, so the site uses Chang throughout — the 1982 spelling is a property of the artifact, not a fact about them. (2) Both certificates print a former home address, and the family confirms both were their homes; they moved between 1982 and 1984. Both addresses are redacted in the published scans by scripts/build-award-scans.mjs. Never publish an unredacted version.',
  },
  {
    id: 'family',
    en: 'She and Dr. Sheng Chang are the parents of three sons — James, Peter and Richard — and grandparents of three grandchildren: Tobin, Jarren and Rhys.',
    zhHant:
      '與夫婿張勝雄醫師育有三子 James、Peter、Richard，並有三名孫輩 Tobin、Jarren、Rhys。',
    status: 'family',
    source: 'confirmed by James Chang (son), 2026-08-05',
    note: 'Names published at the family\'s direction; James is the eldest. The grandchildren were named on 2026-08-05 when their own sites were linked from the footer — naming them there while withholding the names here would have been incoherent, and each of tobinchang.com / jarrenchang.com / rhyschang.com already publishes the name as its domain and title. Ages were supplied but are deliberately NOT published — they go stale the moment they are written, and a living private person\'s age adds nothing a tribute page needs. The grandchildren are given as a count, not by name: they were not named, and several are likely minors.',
  },
  {
    id: 'chinese-school-outcome',
    en: 'The school she founded was later transferred to new leadership, and is no longer running.',
    zhHant: '她所創辦的學校後來移交他人經營，現已停辦。',
    status: 'family',
    source: 'confirmed by James Chang (son), 2026-08-05',
    note: 'Resolves the contradiction in public sources. The PrivateSchoolReview listing at 823 S. First Ave showing an open "Arcadia Chinese School" with 184 students is either stale or a different entity — it is not the school under her tenure. Do not cite that listing.',
  },
  {
    id: 'immigration-arrival',
    en: 'Came to the United States in the late 1960s with her husband, Dr. Sheng Chang.',
    zhHant: '1960年代後期與夫婿張勝雄醫師一同來到美國。',
    status: 'family',
    source: 'confirmed by James Chang (son), 2026-08-05',
    note: 'Exact year, port of arrival and route still open — flagged for the in-depth interview. "Late 1960s" is safe to publish as written.',
  },
  {
    id: 'acupuncture-board',
    en: 'Appointed by California State Assembly Speaker Robert M. Hertzberg as a public member of the California Acupuncture Board, May 2001, for a term expiring July 2004.',
    zhHant:
      '2001年5月經加州眾議院議長 Robert M. Hertzberg 任命為加州針灸委員會公眾委員，任期至2004年7月。',
    status: 'confirmed',
    source:
      'California Acupuncture Board Sunset Report, roster: "MIN M. CHANG (Public Member) July 2004 / Appointed by the Speaker of the Assembly, May 2001" — https://www.acupuncture.ca.gov/pubs_forms/sunset_report.pdf',
    note: 'Listed in the roster as "Min M. Chang". Decide which form of the name the site uses.',
  },
  {
    id: 'methodist-hospital-board',
    en: 'By her own account, she served on the Foundation Board of Methodist Hospital of Southern California in Arcadia, now USC Arcadia Hospital.',
    zhHant:
      '據她本人所述，曾任位於亞凱迪亞的南加州美以美醫院基金會董事，該院現已更名為 USC Arcadia Hospital。',
    status: 'family',
    source:
      'Stated by Min Mey Chang to James Chang (son), relayed 2026-08-10 as "the board". Narrowed to the Foundation Board by the family\'s written biography, supplied 2026-08-20: "Served on the Foundation Board of the USC Arcadia Hospital (formerly the Arcadia Methodist Hospital)."',
    note:
      'HEDGED IN THE COPY 2026-11-08 ("By her own account" / 據她本人所述), at James Chang\'s direction (todo 004, option A): it is the only fact on the site that a public record fails to corroborate, and the page otherwise renders family-tier facts exactly like documented ones. Remove the hedge if a roster ever names her. The sibling methodist-asian-outreach is deliberately NOT hedged — nothing contradicts it. NO YEARS, deliberately — she did not give them and no roster confirms them. PUBLISHED AGAINST A CONTRARY SEARCH, at the family\'s direction, on the understanding that it can be revised. Originally recorded as the hospital board; narrowed to the FOUNDATION board on 2026-08-20, when the family supplied a written biography naming that body specifically. That is a more precise claim from the same source, not a new one, and it does not escape the contrary search — the Foundation roster was among those read. What was checked on 2026-08-09, each roster verified to contain names before the absence was treated as meaningful: the hospital Board of Directors for 1999, 2002, 2003, 2004, 2005 and 2010 (archived rosters) and 2019-2024 (Form 990 Part VII via ProPublica); the Foundation Board of Directors for 2002, 2003, 2004, 2005 and 2019, plus the 39 individual board-member bio pages published around 2010-11. She appears on none of them. Unchecked: pre-1999, 2006-2009, and 2012-2018 — and note the Foundation years read are the thinner set, so the years most likely to carry her are among those never sampled. The definitive source is Form 990 Part VII for 2001-2024, which names every director — ProPublica blocks scripted downloads and the IRS now ships those XMLs only in bulk yearly zips, so it was not run. If this fact is ever challenged, run that before defending it. See also the sibling fact methodist-asian-outreach.',
  },
  {
    id: 'methodist-asian-outreach',
    en: "Served on the hospital's Asian Outreach committee, which advised on cultural matters and helped plan its annual Asian Health Fair.",
    zhHant:
      '曾任南加州美以美醫院亞裔外展委員會（Asian Outreach committee）委員；該委員會就文化事務提供諮詢，並協助籌辦該院一年一度的亞裔健康博覽會。',
    status: 'family',
    source:
      'Her service stated by Min Mey Chang to James Chang (son), relayed 2026-08-10. The committee itself and its remit are confirmed by the hospital: "this committee focuses its efforts on understanding the service needs of the Asian population… advise on cultural matters… plan and volunteer for the hospital\'s annual Asian Health fair" — https://web.archive.org/web/20190718123851/https://www.methodisthospital.org/Foundation/Partners-in-Health/Asian-Outreach.aspx',
    note:
      'The stronger of the two hospital claims, and the reason both are recorded. The committee demonstrably existed under the Methodist Hospital Foundation and its remit matches her record exactly, but its MEMBERSHIP WAS NEVER PUBLISHED in any year sampled — so unlike the board claim there is no roster to contradict her. A family memory of serving "the board" is well explained by a seat here. Note that both claims now name FOUNDATION bodies: the sibling fact was narrowed to the Foundation Board on 2026-08-20. That makes them coherent rather than competing — the same institution, one governing and one advisory — and it is entirely possible she held both, or that one memory is the other. 亞裔外展委員會 is this project\'s rendering of "Asian Outreach committee"; the hospital\'s Chinese pages do not name the committee, so it is not an attested term. The hospital\'s own Chinese name IS attested: 南加州美以美醫院, used throughout its Chinese-language site — NOT 衛理醫院, which is the obvious wrong guess.',
  },
]

// Loaded via import.meta.glob rather than a static import: the file is
// gitignored and legitimately absent in a fresh clone, and a static import
// would fail the build. glob returns {} when nothing matches.
const pendingModules = import.meta.glob<{ pendingFacts?: Fact[] }>(
  './facts.pending.ts',
  { eager: true }
)

const loadedPending: Fact[] = Object.values(pendingModules).flatMap(
  (m) => m.pendingFacts ?? []
)

/** Drafted but unchecked. Never rendered. Empty unless facts.pending.ts exists locally. */
export const pendingFacts: Fact[] = loadedPending

/** The only facts any page may render.
 *
 * Derived from ALL facts, not just `confirmedFacts`. Filtering `confirmedFacts`
 * alone would make the guard vacuous — that array contains no unverified facts
 * by construction, so the filter could never remove anything and the test
 * asserting "nothing unverified renders" could never fail. Deriving from the
 * union means the status field is what actually decides, which is the point.
 * A fact mislabeled 'confirmed' in either file is then caught by
 * `every renderable fact cites a source`.
 */
export const renderableFacts: Fact[] = [...confirmedFacts, ...pendingFacts].filter(
  (f) => f.status !== 'unverified'
)

export const hasPendingFacts = pendingFacts.length > 0
