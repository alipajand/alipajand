import type { MetadataRoute } from "next";

import { NOW_UPDATED } from "data/now";
import { PLAYGROUND_LABS, PLAYGROUND_PATH } from "data/playground";
import { QUALITY_PATH } from "data/quality";
import { RESUME_PATH } from "data/resume";
import { RESUME_FR_PATH, RESUME_FR_REVIEWED } from "data/resumeFr";
import { CANONICAL_URL } from "data/site";
import { getDedicatedCaseStudySlugs } from "utils/projects";
import { currentTime } from "utils/clock";
import { getPublishedPosts } from "utils/posts";
import { CONTRIBUTION_SNAPSHOT } from "utils/contributions";
import { QUALITY_SNAPSHOT } from "utils/quality";
import { resumeUpdated } from "utils/resume";
import { modifiedDate } from "utils/publication";

export const revalidate = 3600;

export default function sitemap(): MetadataRoute.Sitemap {
  const posts = getPublishedPosts(currentTime());
  const postEntries: MetadataRoute.Sitemap = posts.map((post) => ({
    url: `${CANONICAL_URL}/writing/${post.slug}`,
    lastModified: modifiedDate(post),
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  const caseStudyEntries: MetadataRoute.Sitemap = getDedicatedCaseStudySlugs().map((slug) => ({
    url: `${CANONICAL_URL}/portfolio/${slug}`,
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  return [
    {
      url: CANONICAL_URL,
      changeFrequency: "monthly",
      priority: 1,
    },
    {
      url: `${CANONICAL_URL}/writing`,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${CANONICAL_URL}/portfolio`,
      changeFrequency: "monthly",
      priority: 0.85,
    },
    {
      url: `${CANONICAL_URL}${RESUME_PATH}`,
      lastModified: resumeUpdated(CONTRIBUTION_SNAPSHOT),
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${CANONICAL_URL}${RESUME_FR_PATH}`,
      lastModified: RESUME_FR_REVIEWED,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${CANONICAL_URL}/engineering-principles`,
      changeFrequency: "monthly",
      priority: 0.75,
    },
    {
      url: `${CANONICAL_URL}${QUALITY_PATH}`,
      lastModified: QUALITY_SNAPSHOT.collectedAt,
      changeFrequency: "monthly",
      priority: 0.65,
    },
    {
      url: `${CANONICAL_URL}/now`,
      lastModified: NOW_UPDATED,
      changeFrequency: "weekly",
      priority: 0.72,
    },
    {
      url: `${CANONICAL_URL}/open-source`,
      changeFrequency: "monthly",
      priority: 0.78,
    },
    {
      url: `${CANONICAL_URL}${PLAYGROUND_PATH}`,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    ...PLAYGROUND_LABS.map((lab) => ({
      url: `${CANONICAL_URL}${lab.href}`,
      changeFrequency: "monthly" as const,
      priority: 0.55,
    })),
    ...postEntries,
    ...caseStudyEntries,
  ];
}
