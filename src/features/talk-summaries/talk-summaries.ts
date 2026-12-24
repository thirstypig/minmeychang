// Short summaries of her talks, shown under each card on the Talks page.
//
// SOURCE: local Whisper transcripts of each video (2026-12-24), kept outside
// the repo in ~/Projects/minmeychang-work/talks/. Every point is something
// she says at its timestamp. Nothing here comes from another source, and
// nothing goes past what she says: health claims stay attributed to her.
//
// Left out on purpose (James, 2026-12-24): anything that suggests stopping a
// medicine or skipping a doctor. The videos still say it in her own words.
//
// REVIEW GATE: a summary renders only when `reviewedBy` is set. James reads
// each one against the video first. Points he has not checked are marked ⚠
// in the drafts file, and the unit test refuses ⚠ in this file.

export type Bilingual = { en: string; zhHant: string }

export type TalkPoint = Bilingual & {
  /** Seconds into the video where she says it. */
  at: number
}

export type TalkSummary = {
  /** Video length in seconds; every point must fall inside it. */
  durationSec: number
  gist: Bilingual
  points: TalkPoint[]
  /** Who approved it and when. Unset means draft: not shown. */
  reviewedBy?: string
}

const healthTalk2023: TalkSummary = {
  reviewedBy: 'James Chang, 2026-12-24',
  durationSec: 1528,
  gist: {
    en: 'Principal Chang shows the acupressure and daily habits she uses herself, for sleep, eyes and nasal allergies, and keeping her feet warm.',
    zhHant: '張校長示範她自己每天做的穴位按摩與養生習慣：睡眠、眼睛、鼻子過敏，以及保暖雙腳。',
  },
  points: [
    {
      at: 57,
      en: 'Sleep comes first ("poor sleep invites every illness"): before bed she presses Shenmen and Neiguan (three finger-widths above the wrist), 30 times on each hand.',
      zhHant: '睡眠第一，「睡眠不好，百病叢生」：睡前按神門與內關（手腕上三指寬處），兩手各按 30 下。',
    },
    {
      at: 131,
      en: 'Nasal allergies run in her family; she presses firmly on the front section of the fingers, which she calls reflexology.',
      zhHant: '她的鼻子過敏是家族遺傳；她用力按壓手指前段，這就是反射療法（reflexology）。',
    },
    {
      at: 196,
      en: 'Eyes: she presses points on her hands and around her eyes every day, and at 80 she reads and drives without glasses. The key is doing it daily, even while driving or watching TV.',
      zhHant: '眼睛：她每天按手上和眼睛周圍的穴位，年屆八十看書、開車都不必戴眼鏡。重點是天天做，開車、看電視時都可以按。',
    },
    {
      at: 979,
      en: 'Keep your feet warm: warm hands and feet, a cool head. She wears socks day and night, even two pairs to sleep.',
      zhHant: '保暖雙腳：手腳要暖、頭要涼；她白天晚上都穿襪子，睡覺甚至穿兩雙。',
    },
    {
      at: 1176,
      en: "She ends with some light-hearted face reading: don't argue with your spouse over who is right, and draw in your eyebrows, wear lipstick and wear earrings.",
      zhHant: '最後輕鬆談面相：夫妻之間不要爭誰有理；建議畫眉、擦口紅、戴耳環。',
    },
  ],
}

export const summaries: Record<string, TalkSummary> = {
  // The 2023 talk is on two channels; both copies are 25:28, so one summary
  // and one set of timestamps fits both.
  qcPWF8X8KZ4: healthTalk2023,
  LsL4MZIKIaw: healthTalk2023,

  GgInYwAzOds: {
    reviewedBy: 'James Chang, 2026-12-24',
    durationSec: 357,
    gist: {
      en: 'Acupressure on the hands you can do while watching TV at home: for the eyes, ears, nose, neck and shoulders, and Shenmen and Neiguan before sleep.',
      zhHant: '在家一邊看電視一邊就能做的手部穴位保健：眼睛、耳朵、鼻子、肩頸，以及睡前按神門、內關。',
    },
    points: [
      {
        at: 74,
        en: 'Eyes and ears: press points on the fingers firmly with the hard part of a knuckle.',
        zhHant: '眼睛和耳朵：用指關節較硬的地方，用力按手指上的穴位。',
      },
      {
        at: 115,
        en: 'Nasal allergies: pinch or press the fingertips.',
        zhHant: '鼻子過敏：捏或掐指尖。',
      },
      {
        at: 152,
        en: 'Stiff neck and shoulders from too much computer or TV: press along a line on the hand, and get up now and then to do it.',
        zhHant: '看電腦、電視太久肩頸不舒服：按手上的一條線，偶爾起身按一按。',
      },
      {
        at: 182,
        en: 'Massage the face upward and outward twice a day, and around the eyes and the ears too; she says points on the ear reach the whole body.',
        zhHant: '臉部往上、往外揉，一天兩次；眼睛周圍和耳朵也要揉，她說耳朵上的穴位照顧全身。',
      },
      {
        at: 283,
        en: '"Helping others helps yourself": before bed, press Shenmen and Neiguan 30 times each, and again if you wake in the night. Teaching it reminds her to do it every day.',
        zhHant: '「利人利己」：睡前按神門和內關各 30 下，半夜醒來再按一次；教別人也提醒自己天天做。',
      },
    ],
  },

  QEyl_ccnQ3E: {
    reviewedBy: 'James Chang, 2026-12-24',
    durationSec: 1338,
    gist: {
      en: "A walk through the Huntington Library with Principal Chang and her Monday-Wednesday-Friday walking group: qigong, acupressure, and the garden's trees and flowers.",
      zhHant: '和張校長一起逛杭廷頓圖書館：她每週一、三、五的健走隊、八段錦、穴位保健，以及園中的花草樹木。',
    },
    points: [
      {
        at: 139,
        en: 'Her walking group meets at the Huntington Library every Monday, Wednesday and Friday to walk, joke and share.',
        zhHant: '她的健走隊每週一、三、五在杭廷頓圖書館一起走路、說笑、分享。',
      },
      {
        at: 205,
        en: 'The group does Baduanjin (Eight Brocades) qigong together: slow movements, in time with the breath.',
        zhHant: '大家一起做八段錦，動作要慢，配合呼吸。',
      },
      {
        at: 366,
        en: 'Acupressure: Shenmen and Neiguan 30 times each before bed, plus points for back pain, eyes and nasal allergies.',
        zhHant: '穴位保健：睡前按神門、內關各 30 下；也教腰痛、眼睛和鼻子過敏的按法。',
      },
      {
        at: 498,
        en: 'Constipation: drink a large glass of warm water when you wake, eat vegetables (tomatoes, leafy greens), then press the point on the hand.',
        zhHant: '便秘：早上起床先喝一大杯溫水，多吃蔬菜（番茄、葉菜），再按揉手上的穴位。',
      },
      {
        at: 941,
        en: 'She knows every tree in the gardens: podocarpus, camellias, wintersweet, and the Chinese Garden of Flowing Fragrance (流芳園).',
        zhHant: '她認得園裡的每一棵樹：羅漢松、茶花、蠟梅，還有中國園「流芳園」。',
      },
    ],
  },

  i9BwmOG7bfM: {
    reviewedBy: 'James Chang, 2026-12-24',
    durationSec: 212,
    gist: {
      en: 'Nearly 80 and with neither nearsightedness nor reading glasses, Principal Chang shows how she cares for her eyes.',
      zhHant: '年近八十沒有老花也沒有近視，張校長分享她怎麼保養眼睛。',
    },
    points: [
      {
        at: 25,
        en: "Three habits: don't rub your eyes, don't stay up late, and press the points on your fingers often.",
        zhHant: '三個習慣：不要隨便揉眼睛、不要熬夜、常按手指上的穴位。',
      },
      {
        at: 75,
        en: 'Press with the hard part of a knuckle, on both hands; the more the better, even while stopped at a stop sign.',
        zhHant: '用指關節較硬的地方按，兩手都要按，越多越好；開車停在停車標誌前也可以按。',
      },
      {
        at: 108,
        en: 'When reading or working at the computer, close your eyes and rest for a moment before going on.',
        zhHant: '看書、看電腦累了，就閉上眼睛休息一下再繼續。',
      },
      {
        at: 117,
        en: 'Massage the eyebrows and around the eyes, and around the spot where an earlobe is pierced.',
        zhHant: '按摩眉毛和眼睛周圍，以及耳垂上耳洞的周圍。',
      },
    ],
  },

  IQbWJyh5y_Q: {
    reviewedBy: 'James Chang, 2026-12-24',
    durationSec: 207,
    gist: {
      en: 'Neck ache from too much TV or computer: three points on the hand, and a pillow of the right height.',
      zhHant: '看電視、電腦太久頸椎痠痛怎麼辦？三個手部穴位，加上高度合適的枕頭。',
    },
    points: [
      {
        at: 26,
        en: 'Neck ache comes not only from TV and computers; how you sit and your pillow matter too.',
        zhHant: '頸椎痠痛不只來自看電視、看電腦，坐姿和枕頭也有關係。',
      },
      {
        at: 28,
        en: "A pillow neither too high nor too low, so you don't wake with a stiff neck.",
        zhHant: '枕頭不能太高也不能太低，要適中，才不會落枕。',
      },
      {
        at: 33,
        en: 'After watching TV or on waking, press and rub three points on the hand; use a knuckle if pressing is hard. Rub whenever you feel tired, as often as you like.',
        zhHant: '看完電視或睡醒時，按揉手上的三個點；按不動就用指關節揉。累了就揉，一天可以揉很多次。',
      },
    ],
  },

  sL2zaa1Jbgk: {
    reviewedBy: 'James Chang, 2026-12-24',
    durationSec: 265,
    gist: {
      en: 'Simple self-care for the knees, the whole body and the face: pressing, patting and "tendon plucking", and her motto that health starts with yourself.',
      zhHant: '膝蓋、全身和臉部的簡單保健：按揉、拍打、撥筋，以及她的座右銘「保健要靠自己」。',
    },
    points: [
      {
        at: 14,
        en: 'Knees: flex your feet, press the points around the knee (Weizhong, the knee "eyes", Xuehai), then pat.',
        zhHant: '膝蓋：勾腳，按揉膝蓋周圍的委中、膝眼、血海，再拍打。',
      },
      {
        at: 80,
        en: 'The "holographic points" on the hand map the body from head to toe; she pinches along them with a fingernail ("tendon plucking"), 30 times a day.',
        zhHant: '手上的「全息穴位」從頭到腳都對應得到；用指甲掐住撥筋，每天 30 次。',
      },
      {
        at: 141,
        en: 'Face: press the philtrum and pinch the ears for fewer wrinkles; pinch the inner and outer ends of the eyebrows and lift for fewer bags under the eyes.',
        zhHant: '臉部：按人中、捏耳朵，皺紋會少；捏住眉頭、眉尾往上提，眼袋會少。',
      },
      {
        at: 245,
        en: 'Everyone carries their own doctor, she says: health starts with yourself, and with being happy every day.',
        zhHant: '她說每個人身上都有自己的醫生：保健要靠自己，還要天天開心。',
      },
    ],
  },

  'C-NEZCsXqxQ': {
    reviewedBy: 'James Chang, 2026-12-24',
    durationSec: 2068,
    gist: {
      en: 'A 2018 TV interview: coming to America in 1969, hosting talks for new immigrants at home, founding a Chinese school, and how she keeps a positive outlook.',
      zhHant: '2018 年電視專訪：張校長談 1969 年來美、在家辦新移民講座、創辦中文學校，以及她的正向思維。',
    },
    points: [
      {
        at: 103,
        en: 'She came to America in 1969 with her husband, two months after their wedding in Taiwan, and lived in Chicago, Alabama and North Carolina before moving to Los Angeles in 1979. With no Chinese groceries, she made her own tofu, bean sprouts and noodles.',
        zhHant: '1969 年在臺灣婚後兩個月隨先生來美，住過芝加哥、阿拉巴馬和北卡羅來納，1979 年搬到洛杉磯；當年買不到中國菜，豆腐、豆芽、麵條都自己做。',
      },
      {
        at: 193,
        en: 'Each month she hosted talks for new immigrants at her home, inviting doctors, accountants and lawyers to share what they knew. Twenty or thirty people came, and she cooked for them.',
        zhHant: '她每個月在家裡辦新移民講座，請醫師、會計師、律師來分享，常有二、三十人參加，她還親自下廚請大家吃飯。',
      },
      {
        at: 382,
        en: 'The Chinese school began as a summer program with 18 students, then 39 the next month and more than 60 the month after. Her rule was to hire experienced, caring teachers. She ran it for more than thirty years.',
        zhHant: '中文學校從 18 名學生的暑期班開始，第二個月 39 人、第三個月六十多人；她的原則是請有經驗、有愛心的好老師。學校辦了三十多年。',
      },
      {
        at: 756,
        en: 'Asked about setbacks, she says she can\'t remember any, because she doesn\'t hold on to the negative: "Everything has a positive side and a negative side, and I try to think about the positive."',
        zhHant: '被問到遇過什麼挫折時，她說想不起來，因為她不去記負面的事：「每件事都有正面和負面，我盡量往正面想。」',
      },
      {
        at: 1180,
        en: 'She credits Venerable Master Hsing Yun as a great inspiration, and practices his "encourage, praise, comfort" with family and friends.',
        zhHant: '她說星雲大師給她很大的啟發，常把大師教的「鼓勵、讚美、安慰」用在家人和朋友身上。',
      },
    ],
  },
}

/** The summary to show for a video, or undefined while it is a draft. */
export function publishedSummary(
  youtubeId: string,
  from: Record<string, TalkSummary> = summaries,
): TalkSummary | undefined {
  const s = from[youtubeId]
  return s?.reviewedBy ? s : undefined
}

export const timestampUrl = (youtubeId: string, at: number) =>
  `https://www.youtube.com/watch?v=${youtubeId}&t=${at}s`

/** 979 → "16:19". */
export const formatAt = (at: number) =>
  `${Math.floor(at / 60)}:${String(at % 60).padStart(2, '0')}`
