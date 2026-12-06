import type { Project, ProjectLink } from "data/projects";
import { relatedContributionLabel } from "data/projectsUi";
import type { ContributionView } from "utils/contributions";
import type { PostSummary } from "utils/posts";

/**
 * Writing and contributions are referenced by slug and by repository and number so a renamed
 * post or a refreshed contribution snapshot can't leave a stale title on the case study. An
 * unpublished post or a contribution missing from the snapshot is left out rather than linked.
 */
export const resolveRelatedLinks = (
  project: Project,
  posts: readonly PostSummary[],
  contributions: readonly ContributionView[]
): ProjectLink[] => {
  const cs = project.caseStudy;
  const writing = (cs.relatedWriting ?? []).flatMap((slug) => {
    const post = posts.find((candidate) => candidate.slug === slug);
    return post ? [{ label: post.title, href: `/writing/${post.slug}` }] : [];
  });
  const upstream = (cs.relatedContributions ?? []).flatMap(({ repository, number }) => {
    const view = contributions.find(
      (candidate) => candidate.repository === repository && candidate.number === number
    );
    return view
      ? [{ label: relatedContributionLabel(view), href: `/open-source#${view.anchor}` }]
      : [];
  });
  return [...writing, ...upstream, ...project.relatedLinks, ...project.liveLinks];
};
