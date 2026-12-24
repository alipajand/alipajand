import { modifiedDate, publicationTimestamp } from "utils/publication";
import type { Metadata } from "next";

import { ENGINEERING_PRINCIPLES_META_DESCRIPTION } from "data/engineeringPrinciples";
import { NOW_META_DESCRIPTION, NOW_PAGE_TITLE } from "data/now";
import { QUALITY_META_DESCRIPTION, QUALITY_META_TITLE, QUALITY_PATH } from "data/quality";
import { OPEN_SOURCE_META_DESCRIPTION, OPEN_SOURCE_META_TITLE } from "data/openSourcePage";
import type { Project } from "data/projects";
import { PORTFOLIO_META_DESCRIPTION, PORTFOLIO_META_TITLE } from "data/projects";
import {
  RESUME_META_DESCRIPTION,
  RESUME_META_TITLE,
  RESUME_PATH,
  RESUME_PDF_PATH,
} from "data/resume";
import { RESUME_FR_META_DESCRIPTION, RESUME_FR_META_TITLE, RESUME_FR_PATH } from "data/resumeFr";
import {
  PLAYGROUND_META_DESCRIPTION,
  PLAYGROUND_META_TITLE,
  PLAYGROUND_PATH,
  type PlaygroundLab,
} from "data/playground";
import { WRITING_INDEX_DESCRIPTION, WRITING_INDEX_TITLE } from "data/writing";
import { CANONICAL_URL, SITE_NAME, TWITTER_HANDLE } from "data/site";
import type { Post } from "utils/posts";
import { resumeLanguageAlternates } from "utils/resumeFr";

const defaultOgImage = {
  url: "/opengraph-image" as const,
  width: 1200,
  height: 630,
};

const exactTitle = (title: string): NonNullable<Metadata["title"]> => {
  return { absolute: title };
};

const twitterExtras = (): Partial<NonNullable<Metadata["twitter"]>> => {
  if (!TWITTER_HANDLE) return {};
  const at = `@${TWITTER_HANDLE}`;
  return { creator: at, site: at };
};

export const buildWritingIndexMetadata = (): Metadata => {
  const url = `${CANONICAL_URL}/writing`;
  const title = WRITING_INDEX_TITLE;
  return {
    title: exactTitle(title),
    description: WRITING_INDEX_DESCRIPTION,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      url,
      siteName: SITE_NAME,
      title,
      description: WRITING_INDEX_DESCRIPTION,
      locale: "en_US",
      images: [{ ...defaultOgImage, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: WRITING_INDEX_DESCRIPTION,
      images: [defaultOgImage.url],
      ...twitterExtras(),
    },
  };
};

export const buildArticleMetadata = (post: Post, { preview = false } = {}): Metadata => {
  const { contentHtml: _content, ...p } = post;
  void _content;
  const url = `${CANONICAL_URL}/writing/${p.slug}`;
  const metaTitle = p.seoTitle ?? `${p.title} | ${SITE_NAME}`;
  const socialTitle = p.seoTitle ?? p.title;
  const metaDescription = p.seoDescription ?? p.excerpt;
  const images = [
    {
      url: `/writing/${p.slug}/opengraph-image` as const,
      width: 1200,
      height: 630,
      alt: p.title,
    },
  ];

  return {
    title: exactTitle(metaTitle),
    description: metaDescription,
    alternates: { canonical: url },
    ...(preview ? { robots: { index: false, follow: false } } : {}),
    authors: [{ name: SITE_NAME, url: CANONICAL_URL }],
    openGraph: {
      type: "article",
      url,
      siteName: SITE_NAME,
      title: socialTitle,
      description: metaDescription,
      locale: "en_US",
      publishedTime: publicationTimestamp(p.date),
      modifiedTime: publicationTimestamp(modifiedDate(p)),
      authors: [SITE_NAME],
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description: metaDescription,
      images: [`/writing/${p.slug}/opengraph-image`],
      ...twitterExtras(),
    },
  };
};

export const buildPortfolioMetadata = (): Metadata => {
  const url = `${CANONICAL_URL}/portfolio`;
  const title = PORTFOLIO_META_TITLE;
  const description = PORTFOLIO_META_DESCRIPTION;
  return {
    title: exactTitle(title),
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      url,
      siteName: SITE_NAME,
      title,
      description,
      locale: "en_US",
      images: [{ ...defaultOgImage, url: "/portfolio/opengraph-image", alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/portfolio/opengraph-image"],
      ...twitterExtras(),
    },
  };
};

export const buildPortfolioCaseStudyMetadata = (project: Project): Metadata => {
  const url = `${CANONICAL_URL}/portfolio/${project.slug}`;
  const title = project.caseStudyMetaTitle;
  const description = project.caseStudyMetaDescription;
  return {
    title: exactTitle(title),
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      url,
      siteName: SITE_NAME,
      title,
      description,
      locale: "en_US",
      images: [
        { ...defaultOgImage, url: `/portfolio/${project.slug}/opengraph-image`, alt: title },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [`/portfolio/${project.slug}/opengraph-image`],
      ...twitterExtras(),
    },
  };
};

export const buildEngineeringPrinciplesMetadata = (): Metadata => {
  const url = `${CANONICAL_URL}/engineering-principles`;
  const title = "Engineering Principles — Ali Pajand · Senior Software Engineer";
  const description = ENGINEERING_PRINCIPLES_META_DESCRIPTION;
  return {
    title: exactTitle(title),
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      url,
      siteName: SITE_NAME,
      title,
      description,
      locale: "en_US",
      images: [{ ...defaultOgImage, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [defaultOgImage.url],
      ...twitterExtras(),
    },
  };
};

export const buildNowMetadata = (): Metadata => {
  const url = `${CANONICAL_URL}/now`;
  const title = `${NOW_PAGE_TITLE} · ${SITE_NAME}`;
  const description = NOW_META_DESCRIPTION;
  return {
    title: exactTitle(title),
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      url,
      siteName: SITE_NAME,
      title,
      description,
      locale: "en_US",
      images: [{ ...defaultOgImage, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [defaultOgImage.url],
      ...twitterExtras(),
    },
  };
};

export const buildOpenSourceMetadata = (): Metadata => {
  const url = `${CANONICAL_URL}/open-source`;
  const title = OPEN_SOURCE_META_TITLE;
  const description = OPEN_SOURCE_META_DESCRIPTION;
  return {
    title: exactTitle(title),
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      url,
      siteName: SITE_NAME,
      title,
      description,
      locale: "en_US",
      images: [{ ...defaultOgImage, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [defaultOgImage.url],
      ...twitterExtras(),
    },
  };
};

export const buildResumeMetadata = (): Metadata => {
  const url = `${CANONICAL_URL}${RESUME_PATH}`;
  const title = RESUME_META_TITLE;
  const description = RESUME_META_DESCRIPTION;
  return {
    title: exactTitle(title),
    description,
    alternates: {
      canonical: url,
      languages: resumeLanguageAlternates(),
      types: { "application/pdf": `${CANONICAL_URL}${RESUME_PDF_PATH}` },
    },
    openGraph: {
      type: "profile",
      url,
      siteName: SITE_NAME,
      title,
      description,
      locale: "en_US",
      images: [{ ...defaultOgImage, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [defaultOgImage.url],
      ...twitterExtras(),
    },
  };
};

export const buildResumeFrMetadata = (): Metadata => {
  const url = `${CANONICAL_URL}${RESUME_FR_PATH}`;
  const title = RESUME_FR_META_TITLE;
  const description = RESUME_FR_META_DESCRIPTION;
  return {
    title: exactTitle(title),
    description,
    alternates: { canonical: url, languages: resumeLanguageAlternates() },
    openGraph: {
      type: "profile",
      url,
      siteName: SITE_NAME,
      title,
      description,
      locale: "fr_CA",
      images: [{ ...defaultOgImage, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [defaultOgImage.url],
      ...twitterExtras(),
    },
  };
};

const websitePageMetadata = (url: string, title: string, description: string): Metadata => ({
  title: exactTitle(title),
  description,
  alternates: { canonical: url },
  openGraph: {
    type: "website",
    url,
    siteName: SITE_NAME,
    title,
    description,
    locale: "en_US",
    images: [{ ...defaultOgImage, alt: title }],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: [defaultOgImage.url],
    ...twitterExtras(),
  },
});

export const buildEngineeringQualityMetadata = (): Metadata =>
  websitePageMetadata(
    `${CANONICAL_URL}${QUALITY_PATH}`,
    QUALITY_META_TITLE,
    QUALITY_META_DESCRIPTION
  );

export const buildPlaygroundMetadata = (): Metadata =>
  websitePageMetadata(
    `${CANONICAL_URL}${PLAYGROUND_PATH}`,
    PLAYGROUND_META_TITLE,
    PLAYGROUND_META_DESCRIPTION
  );

export const buildPlaygroundLabMetadata = (
  lab: Pick<PlaygroundLab, "href">,
  title: string,
  description: string
): Metadata => websitePageMetadata(`${CANONICAL_URL}${lab.href}`, title, description);
