import { type Locale, type UiKey } from './ui'

// Single source of truth for the site's pages: drives the persistent
// navigation, the previous/next links, and tests/i18n/route-coverage.test.ts.
//
// Structure follows senior-UX guidance (NN/g): several short pages with plain,
// persistent navigation beat one long scroll for readers in their seventies
// and eighties, who are this site's actual audience. Deliberately FLAT — no
// sublevels, one function per link, home reachable from everywhere.
//
// The cost is 12 bilingual routes instead of 4, which is exactly the surface
// where English silently leaks onto a Chinese page. Hence the route test.

export type RouteId =
  | 'home'
  | 'story'
  | 'timeline'
  | 'service'
  | 'talks'
  | 'archive'
  | 'school'
  | 'temple'
  | 'calligraphy'
  | 'numerology'
  | 'notes'

export type Route = {
  id: RouteId
  /** Path segment after the locale prefix. Empty string is the home page. */
  segment: string
  /** Full label, used for page headings and previous/next links. */
  labelKey: UiKey
  /** Short label for the top bar, which must also hold the controls. */
  navLabelKey: UiKey
  /** Meta description. A distinct one per page: reusing the site tagline on
   *  every page gives search engines six identical snippets to choose from. */
  descKey: UiKey
  /** Home is the hub; it is not part of the previous/next reading order. */
  inReadingOrder: boolean
  /** Absent means shown. False keeps the page out of the phone menu, which is
   *  pinned at nine buttons; it is linked from home and the footer instead. */
  inMenu?: boolean
}

export const routes: Route[] = [
  {
    id: 'home',
    descKey: 'descHome',
    segment: '',
    labelKey: 'navHome',
    navLabelKey: 'navHome',
    inReadingOrder: false,
  },
  {
    id: 'story',
    descKey: 'descStory',
    segment: '/story',
    labelKey: 'storyHeading',
    navLabelKey: 'navStory',
    inReadingOrder: true,
  },
  {
    id: 'timeline',
    descKey: 'descTimeline',
    segment: '/timeline',
    labelKey: 'timelineHeading',
    navLabelKey: 'navTimeline',
    inReadingOrder: true,
  },
  {
    id: 'service',
    descKey: 'descService',
    segment: '/service',
    labelKey: 'factsHeading',
    navLabelKey: 'navService',
    inReadingOrder: true,
  },
  {
    id: 'talks',
    descKey: 'descTalks',
    segment: '/talks',
    labelKey: 'talksHeading',
    navLabelKey: 'navTalks',
    inReadingOrder: true,
  },
  {
    id: 'numerology',
    descKey: 'descNumerology',
    segment: '/numerology',
    labelKey: 'numerologyHeading',
    navLabelKey: 'navNumerology',
    inReadingOrder: true,
  },
  {
    id: 'school',
    descKey: 'descSchool',
    segment: '/school',
    labelKey: 'schoolHeading',
    navLabelKey: 'navSchool',
    inReadingOrder: true,
  },
  {
    id: 'temple',
    descKey: 'descTemple',
    segment: '/hsi-lai',
    labelKey: 'templeHeading',
    navLabelKey: 'navTemple',
    inReadingOrder: true,
  },
  {
    id: 'calligraphy',
    descKey: 'descCalligraphy',
    segment: '/calligraphy',
    labelKey: 'calligraphyHeading',
    navLabelKey: 'navCalligraphy',
    inReadingOrder: true,
  },
  {
    id: 'archive',
    descKey: 'descArchive',
    segment: '/archive',
    labelKey: 'archiveTitle',
    navLabelKey: 'navArchive',
    inReadingOrder: true,
  },
  {
    id: 'notes',
    descKey: 'descNotes',
    segment: '/notes',
    labelKey: 'notesTitle',
    navLabelKey: 'navNotes',
    inReadingOrder: false,
    inMenu: false,
  },
]

export const readingOrder = routes.filter((r) => r.inReadingOrder)

/** Absolute path for a route in a given locale. */
export function routePath(locale: Locale, id: RouteId): string {
  const route = routes.find((r) => r.id === id)
  if (!route) throw new Error(`Unknown route id: ${id}`)
  const prefix = locale === 'en' ? '' : '/zh-hant'
  return `${prefix}${route.segment}` || '/'
}

/** The page before and after this one in the reading order. */
export function neighbors(id: RouteId): {
  previous: Route | null
  next: Route | null
} {
  const index = readingOrder.findIndex((r) => r.id === id)
  if (index === -1) return { previous: null, next: null }
  return {
    previous: index > 0 ? readingOrder[index - 1]! : null,
    next: index < readingOrder.length - 1 ? readingOrder[index + 1]! : null,
  }
}
