import { currentTime } from "utils/clock";
import { buildContributionViews, CONTRIBUTION_SNAPSHOT } from "utils/contributions";
import { getPublishedPosts } from "utils/posts";
import { getDedicatedCaseStudyProjects } from "utils/projects";
import { buildSearchIndex } from "utils/searchIndex";

export const dynamic = "force-static";

export const revalidate = 3600;

export function GET() {
  return Response.json(
    buildSearchIndex({
      projects: getDedicatedCaseStudyProjects(),
      posts: getPublishedPosts(currentTime()),
      contributions: buildContributionViews(CONTRIBUTION_SNAPSHOT),
    })
  );
}
