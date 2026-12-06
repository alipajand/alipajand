import type { Metadata } from "next";

import { BreadcrumbJsonLd } from "components/BreadcrumbJsonLd/BreadcrumbJsonLd";
import { CollectionPageJsonLd } from "components/CollectionPageJsonLd/CollectionPageJsonLd";
import { OpenSourcePageContent } from "features/open-source/OpenSourcePageContent";
import { openSourceBreadcrumbs } from "data/breadcrumbs";
import {
  OPEN_SOURCE_META_DESCRIPTION,
  OPEN_SOURCE_META_TITLE,
  OPEN_SOURCE_PROJECTS,
  OPEN_SOURCE_UPSTREAM_PROJECTS,
  openSourceUpstreamRepositoryUrl,
} from "data/openSourcePage";
import { CANONICAL_URL } from "data/site";
import { buildOpenSourceMetadata } from "utils/metadata";
import { toBreadcrumbJsonLdItems } from "utils/breadcrumbs";
import { currentTime } from "utils/clock";
import { CONTRIBUTION_SNAPSHOT } from "utils/contributions";
import { getPublishedPosts } from "utils/posts";

export const metadata: Metadata = buildOpenSourceMetadata();

/**
 * Static, like the rest of the site. GitHub status comes from the committed snapshot
 * (`pnpm data:open-source`); the hourly revalidation only moves article links past their
 * publication dates, as on the writing index.
 */
export const revalidate = 3600;

export default function OpenSourcePage() {
  const pageUrl = `${CANONICAL_URL}/open-source`;
  const publishedArticleHrefs = new Set(
    getPublishedPosts(currentTime()).map((post) => `/writing/${post.slug}`)
  );

  return (
    <>
      <CollectionPageJsonLd
        url={pageUrl}
        name={OPEN_SOURCE_META_TITLE}
        description={OPEN_SOURCE_META_DESCRIPTION}
        items={OPEN_SOURCE_PROJECTS.map((project) => ({
          url: project.repositoryUrl,
          name: project.title,
          description: project.summary,
          type: "SoftwareSourceCode",
          properties: {
            codeRepository: project.repositoryUrl,
            ...(project.programmingLanguage
              ? { programmingLanguage: project.programmingLanguage, runtimePlatform: "Node.js" }
              : {}),
            ...(project.version ? { softwareVersion: project.version } : {}),
          },
        }))}
        mentions={OPEN_SOURCE_UPSTREAM_PROJECTS.map((project) => ({
          url: openSourceUpstreamRepositoryUrl(project),
          name: project.title,
          type: "SoftwareSourceCode",
          properties: { codeRepository: openSourceUpstreamRepositoryUrl(project) },
        }))}
      />
      <BreadcrumbJsonLd items={toBreadcrumbJsonLdItems(openSourceBreadcrumbs(), pageUrl)} />
      <OpenSourcePageContent
        snapshot={CONTRIBUTION_SNAPSHOT}
        publishedArticleHrefs={publishedArticleHrefs}
      />
    </>
  );
}
