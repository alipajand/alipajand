import type { Metadata } from "next";

import { BreadcrumbJsonLd } from "components/BreadcrumbJsonLd/BreadcrumbJsonLd";
import { CollectionPageJsonLd } from "components/CollectionPageJsonLd/CollectionPageJsonLd";
import { OpenSourcePageContent } from "features/open-source/OpenSourcePageContent";
import { openSourceBreadcrumbs } from "data/breadcrumbs";
import {
  OPEN_SOURCE_META_DESCRIPTION,
  OPEN_SOURCE_META_TITLE,
  OPEN_SOURCE_PROJECTS,
} from "data/openSourcePage";
import { CANONICAL_URL } from "data/site";
import { buildOpenSourceMetadata } from "utils/metadata";
import { toBreadcrumbJsonLdItems } from "utils/breadcrumbs";
import { currentTime } from "utils/clock";
import { getContributionSnapshot } from "utils/githubContributions";
import { getPublishedPosts } from "utils/posts";

export const metadata: Metadata = buildOpenSourceMetadata();

export const dynamic = "force-dynamic";

export default async function OpenSourcePage() {
  const activity = await getContributionSnapshot();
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
            programmingLanguage: "TypeScript",
            runtimePlatform: "Node.js",
            softwareVersion: project.version,
          },
        }))}
      />
      <BreadcrumbJsonLd items={toBreadcrumbJsonLdItems(openSourceBreadcrumbs(), pageUrl)} />
      <OpenSourcePageContent activity={activity} publishedArticleHrefs={publishedArticleHrefs} />
    </>
  );
}
