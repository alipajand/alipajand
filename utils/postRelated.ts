import type { Project } from "data/projects";
import { PLAYGROUND_LABS } from "data/playground";
import { relatedContributionLabel } from "data/projectsUi";
import type { ContributionView } from "utils/contributions";
import { contributionKey } from "utils/contributionSnapshot";
import { formatShortDate } from "utils/date";
import type { PostSummary } from "utils/posts";

export interface RelatedLink {
  label: string;
  href: string;
  meta: string;
}

export interface PostRelated {
  caseStudies: RelatedLink[];
  contributions: RelatedLink[];
  experiments: RelatedLink[];
  posts: RelatedLink[];
}

const RELATED_POST_LIMIT = 3;
const MORE_POST_LIMIT = 5;

const tagKeys = (post: Pick<PostSummary, "tags">): Set<string> =>
  new Set((post.tags ?? []).map((tag) => tag.toLowerCase()));

/** Published posts that share the most topics with this one, newest first among equals. */
export const relatedPosts = (
  post: Pick<PostSummary, "slug" | "tags">,
  posts: readonly PostSummary[],
  limit = RELATED_POST_LIMIT
): PostSummary[] => {
  const own = tagKeys(post);
  return posts
    .filter((candidate) => candidate.slug !== post.slug)
    .map((candidate) => ({
      candidate,
      shared: [...tagKeys(candidate)].filter((key) => own.has(key)).length,
    }))
    .filter(({ shared }) => shared > 0)
    .sort((a, b) => b.shared - a.shared || b.candidate.date.localeCompare(a.candidate.date))
    .slice(0, limit)
    .map(({ candidate }) => candidate);
};

/**
 * The next reads after a post: closest topics first, newest among equals, then the newest of the
 * rest so the list is always full. Posts already linked under Related are skipped.
 */
export const morePosts = (
  post: Pick<PostSummary, "slug" | "tags">,
  posts: readonly PostSummary[],
  { exclude = [], limit = MORE_POST_LIMIT }: { exclude?: readonly string[]; limit?: number } = {}
): PostSummary[] => {
  const own = tagKeys(post);
  const skip = new Set([post.slug, ...exclude]);
  return posts
    .filter((candidate) => !skip.has(candidate.slug))
    .map((candidate) => ({
      candidate,
      shared: [...tagKeys(candidate)].filter((key) => own.has(key)).length,
    }))
    .sort((a, b) => b.shared - a.shared || b.candidate.date.localeCompare(a.candidate.date))
    .slice(0, limit)
    .map(({ candidate }) => candidate);
};

/**
 * Case studies list the posts they relate to (`relatedWriting`), so a post finds its case
 * studies by looking back rather than keeping a second list that could drift. Contributions are
 * read from the snapshot; one that has left it is dropped rather than linked with a stale title.
 */
export const resolvePostRelated = (
  post: PostSummary,
  {
    posts,
    projects,
    contributions,
  }: {
    posts: readonly PostSummary[];
    projects: readonly Project[];
    contributions: readonly ContributionView[];
  }
): PostRelated => ({
  caseStudies: projects
    .filter((project) => project.caseStudy.relatedWriting?.includes(post.slug))
    .map((project) => ({
      label: project.name,
      href: `/portfolio/${project.slug}`,
      meta: project.caseStudyTitle,
    })),
  contributions: (post.contributions ?? []).flatMap((ref) => {
    const view = contributions.find((candidate) => contributionKey(candidate) === ref);
    return view
      ? [
          {
            label: relatedContributionLabel(view),
            href: `/open-source#${view.anchor}`,
            meta: view.statusLabel,
          },
        ]
      : [];
  }),
  experiments: (post.experiments ?? []).map((experiment) => ({
    label: experiment.label,
    href: experiment.href,
    meta: PLAYGROUND_LABS.find((lab) => experiment.href.split("#")[0] === lab.href)?.title ?? "",
  })),
  posts: relatedPosts(post, posts).map((candidate) => ({
    label: candidate.title,
    href: `/writing/${candidate.slug}`,
    meta: formatShortDate(candidate.date),
  })),
});

export const hasRelated = (related: PostRelated): boolean =>
  Object.values(related).some((links) => links.length > 0);
