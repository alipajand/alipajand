import { MAINTAINED_REPOSITORIES, type MaintainedRepository } from "data/contributionSources";
import {
  type CaseStudySlug,
  HOME_OPEN_SOURCE_UPSTREAM_SHOWN,
  HOME_STRATA_LAYERS,
  HOME_WORK,
  type HomeWorkEntry,
  homeWorkLiveEvidence,
  homeWorkReleaseEvidence,
} from "data/homepage";
import {
  MAINTAINED_TOOL_SUMMARIES,
  OPEN_SOURCE_PROJECTS,
  OPEN_SOURCE_UPSTREAM_PROJECTS,
} from "data/openSourcePage";
import type { Project, ProjectFigure } from "data/projects";
import {
  type ContributionView,
  type FeaturedPull,
  featuredPulls,
  formatContributionDate,
  upstreamRole,
} from "utils/contributions";
import type { ContributionSnapshot, SnapshotRelease } from "utils/contributionSnapshot";
import { getProjectBySlug } from "utils/projects";

export interface StrataLayer {
  name: string;
  stack: string;
  work: { name: string; href: string }[];
}

export interface HomeWorkView {
  project: Project;
  entry: HomeWorkEntry;
  evidence: string;
  preview: ProjectFigure | null;
}

export interface MaintainedToolView {
  repository: MaintainedRepository;
  title: string;
  line: string;
  href: string;
  release: SnapshotRelease | null;
}

export interface UpstreamView {
  title: string;
  repository: string;
  role: string;
  /** Merged work described in plain words; it replaces the list of newest items. */
  featured: FeaturedPull[];
  shown: ContributionView[];
  more: number;
}

const projectFor = (slug: CaseStudySlug): Project => {
  const project = getProjectBySlug(slug);
  if (!project?.hasDedicatedCaseStudy) {
    throw new Error(`Homepage: "${slug}" is not a published case study`);
  }
  return project;
};

const releaseFor = (snapshot: ContributionSnapshot, repository: string): SnapshotRelease | null =>
  snapshot.repositories.find((entry) => entry.nameWithOwner === repository)?.latestRelease ?? null;

const hostOf = (href: string) => new URL(href).host.replace(/^www\./, "");

export const homeStrataLayers = (): StrataLayer[] =>
  HOME_STRATA_LAYERS.map((layer) => ({
    name: layer.name,
    stack: layer.stack,
    work: layer.work.map((slug) => ({ name: projectFor(slug).name, href: `/portfolio/${slug}` })),
  }));

const evidenceText = (
  entry: HomeWorkEntry,
  project: Project,
  snapshot: ContributionSnapshot
): string => {
  const { evidence } = entry;
  if (evidence.kind === "employment") return evidence.note;
  if (evidence.kind === "live") {
    const [live] = project.liveLinks;
    if (!live) throw new Error(`Homepage: ${project.name} has no live link to cite`);
    return homeWorkLiveEvidence(live.label, hostOf(live.href));
  }
  const release = releaseFor(snapshot, evidence.repository);
  if (!release) throw new Error(`Homepage: no release of ${evidence.repository} in the snapshot`);
  return homeWorkReleaseEvidence(release.tag, formatContributionDate(release.publishedAt));
};

export const homeWorkViews = (snapshot: ContributionSnapshot): HomeWorkView[] =>
  HOME_WORK.map((entry) => {
    const project = projectFor(entry.slug);
    const preview = entry.preview
      ? (project.caseStudy.interfaceEvidence?.find((figure) => figure.src === entry.preview) ??
        null)
      : null;
    if (entry.preview && !preview) {
      throw new Error(`Homepage: ${entry.preview} is not one of ${project.name}'s figures`);
    }
    return { project, entry, evidence: evidenceText(entry, project, snapshot), preview };
  });

export const maintainedToolViews = (snapshot: ContributionSnapshot): MaintainedToolView[] =>
  MAINTAINED_REPOSITORIES.map((repository) => {
    const url = `https://github.com/${repository}`;
    const project = OPEN_SOURCE_PROJECTS.find((entry) => entry.repositoryUrl === url);
    if (!project) throw new Error(`Homepage: ${repository} is not listed on /open-source`);
    return {
      repository,
      title: project.title,
      line: MAINTAINED_TOOL_SUMMARIES[repository],
      href: project.caseStudyHref ?? url,
      release: releaseFor(snapshot, repository),
    };
  });

const isMerged = (view: ContributionView): boolean =>
  view.kind === "pr" && view.status === "merged";
const isOpenPull = (view: ContributionView): boolean =>
  view.kind === "pr" && view.status === "open";

/**
 * Upstream projects that have merged my work, with their featured pull requests, or their newest
 * merged ones when none is featured. The rest are counted, not dropped silently.
 */
export const upstreamViews = (views: readonly ContributionView[]): UpstreamView[] =>
  OPEN_SOURCE_UPSTREAM_PROJECTS.flatMap((project) => {
    const items = views.filter((view) => view.repository === project.repository);
    const merged = items.filter(isMerged);
    if (merged.length === 0) return [];
    const featured = featuredPulls(project, items);
    const shown = featured.length ? [] : merged.slice(0, HOME_OPEN_SOURCE_UPSTREAM_SHOWN);
    return {
      title: project.title,
      repository: project.repository,
      role: upstreamRole(project, items),
      featured,
      shown,
      more: items.length - featured.length - shown.length,
    };
  });

export interface UpstreamSummary {
  merged: number;
  mergedProjects: number;
  open: number;
  /** Merged pull requests in repositories without an entry of their own. */
  alsoMerged: ContributionView[];
  /** Open pull requests in projects that have not merged any of mine yet. */
  inReview: ContributionView[];
}

/** Counts and leftovers from the snapshot, so every merged project is named on the homepage. */
export const upstreamSummary = (views: readonly ContributionView[]): UpstreamSummary => {
  const merged = views.filter(isMerged);
  const open = views.filter(isOpenPull);
  const mergedRepositories = new Set(merged.map((view) => view.repository));
  const listed = new Set<string>(OPEN_SOURCE_UPSTREAM_PROJECTS.map((entry) => entry.repository));
  return {
    merged: merged.length,
    mergedProjects: mergedRepositories.size,
    open: open.length,
    alsoMerged: merged.filter((view) => !listed.has(view.repository)),
    inReview: open.filter((view) => !mergedRepositories.has(view.repository)),
  };
};
