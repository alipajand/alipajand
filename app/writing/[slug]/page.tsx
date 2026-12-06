import { notFound } from "next/navigation";

import { ArticleJsonLd } from "components/ArticleJsonLd/ArticleJsonLd";
import { BreadcrumbJsonLd } from "components/BreadcrumbJsonLd/BreadcrumbJsonLd";
import { WritingLaunchPageContent } from "features/writing/WritingLaunchPageContent";
import { WritingPostPageContent } from "features/writing/WritingPostPageContent";
import { writingPostBreadcrumbs } from "data/breadcrumbs";
import { CANONICAL_URL } from "data/site";
import { WRITING_LAUNCH_ARTICLES } from "data/writing";
import { currentTime } from "utils/clock";
import { buildContributionViews, CONTRIBUTION_SNAPSHOT } from "utils/contributions";
import { morePosts, relatedPosts, resolvePostRelated } from "utils/postRelated";
import { getDedicatedCaseStudyProjects } from "utils/projects";
import { getGeneratedPostSlugs, getPublishedPosts, getRoutablePost } from "utils/posts";
import { isPreview } from "utils/publication";
import { buildArticleMetadata } from "utils/metadata";
import { toBreadcrumbJsonLdItems } from "utils/breadcrumbs";
import type { Metadata } from "next";

export const dynamicParams = false;

export const revalidate = 3600;

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return getGeneratedPostSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const now = currentTime();
  const post = getRoutablePost(slug, now);
  if (!post) return { title: "Not found" };
  return buildArticleMetadata(post, { preview: isPreview(post, now) });
}

export default async function PostPage({ params }: PageProps) {
  const { slug } = await params;
  const now = currentTime();
  const post = getRoutablePost(slug, now);
  if (!post) notFound();
  const preview = isPreview(post, now);

  const { contentHtml, headings, diagrams, ...postForJsonLd } = post;
  const published = getPublishedPosts(now);
  const related = resolvePostRelated(post, {
    posts: published,
    projects: getDedicatedCaseStudyProjects(),
    contributions: buildContributionViews(CONTRIBUTION_SNAPSHOT),
  });

  const postUrl = `${CANONICAL_URL}/writing/${post.slug}`;
  const article = {
    slug: post.slug,
    title: post.title,
    date: post.date,
    ...(post.updated ? { updated: post.updated } : {}),
    readingMinutes: post.readingMinutes,
    excerpt: post.excerpt,
    tags: post.tags ?? [],
    sources: post.sources ?? [],
    contentHtml,
    headings,
    diagrams,
  };

  return (
    <>
      {preview ? null : (
        <>
          <ArticleJsonLd post={postForJsonLd} />
          <BreadcrumbJsonLd
            items={toBreadcrumbJsonLdItems(writingPostBreadcrumbs(post.title), postUrl)}
          />
        </>
      )}
      {WRITING_LAUNCH_ARTICLES.includes(post.slug) ? (
        <WritingLaunchPageContent post={article} related={related} />
      ) : (
        <WritingPostPageContent
          post={article}
          related={related}
          posts={morePosts(post, published, {
            exclude: relatedPosts(post, published).map((candidate) => candidate.slug),
          }).map(({ slug: postSlug, title, date }) => ({ slug: postSlug, title, date }))}
        />
      )}
    </>
  );
}
