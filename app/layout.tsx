import type { Metadata, Viewport } from "next";
import "./globals.css";
import {
  CANONICAL_URL,
  HOME_OPEN_GRAPH_DESCRIPTION,
  HOME_OPEN_GRAPH_TITLE,
  HOME_TITLE,
  SITE_META_DESCRIPTION,
  SITE_NAME,
  TAGLINE,
  TWITTER_HANDLE,
} from "data/site";
import { PropsWithChildren } from "react";
import { archivo, geistMono } from "./fonts";
import { Analytics } from "components/Analytics/Analytics";
import { SiteShell } from "components/hairline/SiteShell/SiteShell";
import { StructuredData } from "components/StructuredData/StructuredData";
import { RouteChangeFocus } from "components/RouteChangeFocus/RouteChangeFocus";
import { FEED_PATH } from "utils/feed";
import { LLMS_TXT_PATH } from "utils/llms";
import { SCROLL_PLACE_SCRIPT } from "utils/scrollPlace";
import { THEME_COLOR, THEME_SCRIPT } from "utils/theme/themeConfig";

export const metadata: Metadata = {
  metadataBase: new URL(CANONICAL_URL),
  title: {
    default: HOME_TITLE,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_META_DESCRIPTION,
  authors: [{ name: SITE_NAME, url: CANONICAL_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  applicationName: SITE_NAME,
  referrer: "origin-when-cross-origin",
  formatDetection: {
    telephone: false,
    date: false,
    address: false,
    email: false,
    url: false,
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: CANONICAL_URL,
    siteName: SITE_NAME,
    title: HOME_OPEN_GRAPH_TITLE,
    description: HOME_OPEN_GRAPH_DESCRIPTION,
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: `${SITE_NAME} | ${TAGLINE}`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: HOME_OPEN_GRAPH_TITLE,
    description: HOME_OPEN_GRAPH_DESCRIPTION,
    images: ["/opengraph-image"],
    ...(TWITTER_HANDLE ? { creator: `@${TWITTER_HANDLE}`, site: `@${TWITTER_HANDLE}` } : {}),
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: SITE_NAME,
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: THEME_COLOR.light },
    { media: "(prefers-color-scheme: dark)", color: THEME_COLOR.dark },
  ],
  colorScheme: "light dark",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
};

/** Only where Vercel serves the analytics script: not locally and not in CI. */
const ANALYTICS_ENABLED = process.env.VERCEL === "1";

export default function RootLayout({ children }: PropsWithChildren) {
  return (
    <html
      lang="en"
      className={`${archivo.variable} ${geistMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: SCROLL_PLACE_SCRIPT }} />
        <link
          rel="alternate"
          type="application/rss+xml"
          title={`${SITE_NAME} — Writing`}
          href={`${CANONICAL_URL}${FEED_PATH}`}
        />
        <link
          rel="alternate"
          type="text/plain"
          title={`${SITE_NAME} — summary for language models`}
          href={`${CANONICAL_URL}${LLMS_TXT_PATH}`}
        />
      </head>
      <body>
        <StructuredData />
        <RouteChangeFocus />
        <SiteShell>{children}</SiteShell>
        {ANALYTICS_ENABLED ? <Analytics /> : null}
      </body>
    </html>
  );
}
