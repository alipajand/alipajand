import type { Metadata } from "next";

import { BreadcrumbJsonLd } from "components/BreadcrumbJsonLd/BreadcrumbJsonLd";
import {
  AI_LAB_SLUG,
  AI_META_DESCRIPTION,
  AI_META_TITLE,
  AI_TITLE,
  PROVENANCE_WRITING,
} from "data/aiLab/lab";
import { playgroundLabBreadcrumbs } from "data/breadcrumbs";
import { PLAYGROUND_LABS } from "data/playground";
import { CANONICAL_URL } from "data/site";
import { AiLab } from "features/playground/ai/AiLab";
import { toBreadcrumbJsonLdItems } from "utils/breadcrumbs";
import { currentTime } from "utils/clock";
import { buildPlaygroundLabMetadata } from "utils/metadata";
import { getPublishedPosts } from "utils/posts";

const lab = PLAYGROUND_LABS.find((entry) => entry.slug === AI_LAB_SLUG)!;

export const metadata: Metadata = buildPlaygroundLabMetadata(
  lab,
  AI_META_TITLE,
  AI_META_DESCRIPTION
);

/** Static; the hourly revalidation only moves the writing links past their publication dates. */
export const revalidate = 3600;

export default function AiPage() {
  const writing = getPublishedPosts(currentTime())
    .filter((post) => PROVENANCE_WRITING.slugs.includes(post.slug))
    .map(({ slug, title }) => ({ slug, title }));
  return (
    <>
      <BreadcrumbJsonLd
        items={toBreadcrumbJsonLdItems(
          playgroundLabBreadcrumbs(AI_TITLE),
          `${CANONICAL_URL}${lab.href}`
        )}
      />
      <AiLab writing={writing} />
    </>
  );
}
