import type { Metadata, Viewport } from 'next'
import { Archivo, IBM_Plex_Mono } from 'next/font/google'
import Link from 'next/link'
import ScrollToTopOnNavigate from '@/components/ScrollToTopOnNavigate'
import CookieConsent from '@/components/CookieConsent'
import ToastProvider from '@/components/ToastProvider'
import { SiteCopyProvider } from '@/components/SiteCopy'
import { getSiteCopy } from '@/lib/api'
import { SHARE_IMAGES } from '@/lib/seo'
import { SITE_URL } from '@/lib/config'
import { COPY } from '@/constants/copy'
import './globals.css'

// The TWO faces of sites/linkshareasale.html.
//
// ARCHIVO IS LOADED WITH ITS WIDTH AXIS, and that is not optional — it is the
// single most load-bearing line in this file. Every heading, every price and
// every sale-sign capital on this site is set at `font-stretch: 72%` (65% on a
// coupon stub, 78% on a price), and `font-stretch` DOES NOTHING unless the
// variable font actually carries `wdth`. Without `axes: ['wdth']` the browser
// silently renders the normal width, no error appears anywhere, and the whole
// design degrades into a generic grotesque. netbetus hit exactly this.
//
// IBM PLEX MONO carries everything a till would have printed: the kickers, the
// receipt, the ticket numbers on the FAQ, the facts under a tag, the counts,
// the footer column heads. It is NOT the display face, which is the opposite
// of most of this network — a condensed 900 capital at 13px is a blob, and a
// monospace at 13px is a label.
const archivo = Archivo({ variable: '--font-archivo', subsets: ['latin'], axes: ['wdth'] })
const plexMono = IBM_Plex_Mono({
  variable: '--font-plex-mono',
  subsets: ['latin'],
  weight: ['400', '500', '600'],
})

/**
 * Subscribe capture: every entry point on this site — the newsletter form and,
 * where the site has one, the timed subscribe modal.
 *
 * The components, the /api/newsletter route and the backend double-opt-in flow
 * are never touched by this; it only decides whether they are rendered. That is
 * the point of a flag rather than deleted markup: turning capture off and back
 * on is one edit, and nothing has to be rebuilt from memory.
 */
const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME ?? 'Link Share a Sale'

// Both strings live in COPY so this site's wording is defined in exactly one
// place — the same place the page-level titles and descriptions come from.
// The previous SITE_DESCRIPTION here was byte-identical to a sibling domain's,
// which made this site's default meta/og/twitter description duplicate content
// on every page that falls back to it.
const SITE_TITLE = `${SITE_NAME} — ${COPY.site.titleTail}`
const SITE_DESCRIPTION = `${SITE_NAME} ${COPY.site.description}`

export const metadata: Metadata = {
  // THE origin every relative canonical and og:url in the app resolves
  // against. `SITE_URL` is validated at module load (see lib/config), so the
  // old `|| 'https://…'` literal is gone: a second hardcoded host here is
  // exactly how the canonical and the sitemap drifted onto different hosts.
  metadataBase: new URL(SITE_URL),
  // Root default. Every page overrides it with its own path, so each URL
  // gets a SELF-referencing canonical rather than inheriting the homepage's.
  alternates: { canonical: '/' },
  title: {
    // Home & inner pages set their own; this is the SEO-friendly fallback title.
    default: SITE_TITLE,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  // Terms that describe what THIS site publishes. The generic set that was
  // here was shared with a sibling domain and described neither in particular.
  keywords: [...COPY.site.keywords, SITE_NAME],
  // Tab icon.
  //
  // This used to offer ONLY icon.svg. Browsers that do not take an SVG favicon
  // — Safari most visibly — then had nothing to fall back to, because
  // /favicon.ico 404'd, so they showed a placeholder or a stale cached icon
  // instead of this site's own mark. app/favicon.ico now holds 16/32/48 rasters
  // cut from that same artwork, and Next links it automatically from the file
  // convention, so it is deliberately NOT repeated here.
  //
  // `apple` DOES have to be listed: an explicit icons object suppresses the
  // apple-icon file convention, so app/apple-icon.tsx was generating a 180x180
  // PNG at /apple-icon that no page ever linked to.
  icons: {
    icon: [{ url: '/icon.svg', type: 'image/svg+xml' }],
    apple: [{ url: '/apple-icon', sizes: '180x180', type: 'image/png' }],
  },
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    // Relative on purpose: Next resolves it against metadataBase, so og:url
    // and the canonical can never disagree about the host.
    url: '/',
    images: SHARE_IMAGES,
  },
  // The card TYPE only. A title and description here were inherited by every
  // page that does not set `twitter` itself — nearly all of them — so a shared
  // /casinos or /about went out on X under the HOME page's title. With these
  // tags absent, X reads the page's own og:title, og:description and og:image.
  twitter: { card: 'summary_large_image' },
  robots: { index: true, follow: true },
  manifest: '/manifest.webmanifest',
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  // Search-engine ownership verification, supplied per environment. Absent env
  // vars simply produce no tag, so nothing has to be committed to the repo.
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
    yandex: process.env.NEXT_PUBLIC_YANDEX_VERIFICATION,
    other: {
      ...(process.env.NEXT_PUBLIC_BING_VERIFICATION
        ? { 'msvalidate.01': process.env.NEXT_PUBLIC_BING_VERIFICATION }
        : {}),
      ...(process.env.NEXT_PUBLIC_PINTEREST_VERIFICATION
        ? { 'p:domain_verify': process.env.NEXT_PUBLIC_PINTEREST_VERIFICATION }
        : {}),
    },
  },
}

/**
 * Viewport + theme colour.
 *
 * Next 14 moved these out of `metadata` into their own export; leaving
 * themeColor in `metadata` is silently ignored, which is why the sites had no
 * theme-color at all. `viewport-fit=cover` is deliberately omitted — nothing
 * here draws into the notch area.
 */
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#f4f1ea',
}

/*
 * Which admin field renames which menu item. Declared beside NAV_LINKS so the
 * two cannot drift: a link added above with no entry here simply keeps its
 * own label, which is the right failure.
 */
/** A nav link — the mockup's `.hdr .nav a`: sentence case, semibold, 15px,
 *  no fill, no box, no rule. It only changes colour on hover.
 *
 *  It is NOT `.lbl` and it is NOT the condensed display face. The monospace
 *  marks things that are not links — kickers, counts, the facts under a tag —
 *  and the condensed 900 is for headings and prices. Four nav entries in
 *  either treatment would make the one row a reader actually navigates with
 *  look like the least clickable thing on the page.
 *
 *  The hover is a YELLOW FILL rather than a colour change, which is the
 *  mockup's own and is what this site does everywhere: a thing being pointed
 *  at goes yellow. Ink on the yellow is 12.92:1. */
/** A footer column head — the mockup's `.ftr h4`: 12.5px of the monospace
 *  on 0.1em, in YELLOW, with no rule under it. `.lbl`, because on this site
 *  a small tracked label is always the till face. The yellow is 12.92:1 on
 *  the ink. */
// The 11 legal pages split into the footer's three columns, as in the mockup.
// Every page in LEGAL_PAGES lands in exactly one of them.
/**
 * Which admin field renames which footer link, keyed by the page's slug.
 *
 * The LABEL only. The slug stays whatever legalPages.ts says, so renaming a
 * link in the admin can never change its URL or break an existing link, and a
 * page with no entry here simply keeps the label the site ships.
 */
/** The header dropdown panel, in this site's own palette.
 *
 *  `NavDropdown` is byte-identical on every site in the network and takes its
 *  whole appearance from these four strings. Here it is a white card on the
 *  same 2px ink edge and the same hard offset shadow every other object on
 *  the site carries — a panel is a thing you can press, so it is built like
 *  one. A hovered row goes YELLOW, which is what everything pointed at does.
 */
/** The phone menu (below `md`), in this site's own palette — the mockup's
 *  `.burger` and `.mnav`: a 46px button on a 10px corner with a 2px ink edge,
 *  over rows parted by hairlines.
 *
 *  The trigger is the one control in the header bar at phone width, so it
 *  carries the full 2px ink border and goes yellow when pressed, exactly like
 *  every button on the site. */
export default async function RootLayout({
  children,
  header,
  footer,
}: Readonly<{
  children: React.ReactNode
  header: React.ReactNode
  footer: React.ReactNode
}>) {
  /*
   * The SITE's chrome wording, for the providers that wrap children.
   *
   * The header and footer come in as PARALLEL SLOTS, so each can resolve
   * its own scope: on /special-offers/[slug] the slot knows the offer and
   * asks for that casino's chrome, everywhere else it asks for the site's.
   * That is the whole reason the chrome left this file.
   */
  const siteCopy = await getSiteCopy()

  return (
    <html lang="en" className={`${archivo.variable} ${plexMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-cream text-ink">
        {/* Opens every page at its top — see the component. */}
        <ScrollToTopOnNavigate />
        <SiteCopyProvider copy={siteCopy}>
        <ToastProvider>
        {header}

        <div className="flex-1">{children}</div>

        {footer}

        <CookieConsent />
        </ToastProvider>
        </SiteCopyProvider>
      </body>
    </html>
  )
}
