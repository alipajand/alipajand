import { ABOUT_PARAGRAPHS } from "data/about";
import { CONTACT_AVAILABILITY } from "data/contact";
import { MAINTAINED_REPOSITORIES } from "data/contributionSources";
import { EDUCATION, EXPERIENCE, type EducationEntry } from "data/experience";
import { HIRING_FIT_CARDS } from "data/hiringFit";
import { LINKS } from "data/links";
import { MAINTAINED_TOOL_SUMMARIES, OPEN_SOURCE_UPSTREAM_PROJECTS } from "data/openSourcePage";
import type { Project } from "data/projects";
import {
  type CaseStudyLineRef,
  RESUME_ACHIEVEMENTS,
  RESUME_COMPLEMENT_CARD,
  RESUME_REVIEWED,
  RESUME_ROLE_HIGHLIGHTS,
  RESUME_SPECIALIZATION_CARD,
  RESUME_STRONGEST_WORK,
  RESUME_SUMMARY_ABOUT_STARTS_WITH,
  RESUME_WALKTHROUGH_THEMES,
  type ResumeRoleHighlights,
} from "data/resume";
import { CANONICAL_URL, LOCATION, SITE_META_DESCRIPTION, SITE_NAME, TAGLINE } from "data/site";
import type { ContributionSnapshot } from "utils/contributionSnapshot";
import {
  buildContributionViews,
  CONTRIBUTION_SNAPSHOT,
  featuredPulls,
  upstreamRole,
} from "utils/contributions";
import { getOrderedProjects, isQualifiedOutcome, statesFigure } from "utils/projects";

export interface ResumeLink {
  label: string;
  href: string;
  /** The address as printed after the link text, without the scheme. */
  printUrl: string;
}

export interface ResumeCaseStudyLink extends ResumeLink {
  name: string;
  title: string;
}

export interface ResumeRole {
  id: string;
  organization: string;
  role: string;
  period: string;
  /** The published one-line summary, shown when the role has no case-study bullets. */
  summary: string | null;
  bullets: string[];
  caseStudy: ResumeCaseStudyLink | null;
}

export interface ResumeCompetencyGroup {
  id: string;
  title: string;
  items: string[];
}

export interface ResumeAchievement {
  id: string;
  text: string;
  caseStudy: ResumeCaseStudyLink;
}

export interface ResumeIndependentProject {
  id: string;
  name: string;
  role: string;
  context: string;
  outcome: string;
  live: ResumeLink | null;
  caseStudy: ResumeCaseStudyLink | null;
}

export interface ResumeMaintainedProject {
  title: string;
  summary: string;
  repository: ResumeLink;
  release: { tag: string; date: string; href: string } | null;
}

export interface ResumeUpstreamProject {
  title: string;
  role: string;
  repository: ResumeLink;
  merged: number;
  open: number;
  /** The featured merged pull requests in one line, with a link to each. */
  highlight: { text: string; pulls: { link: ResumeLink; release: string | null }[] } | null;
}

export interface ResumeWalkthrough {
  id: string;
  title: string;
  items: ResumeCaseStudyLink[];
}

export interface Resume {
  name: string;
  headline: string;
  location: string;
  availability: string;
  updated: string;
  site: ResumeLink;
  contact: ResumeLink[];
  summary: string[];
  specialization: { title: string; depth: string };
  complement: { title: string; depth: string };
  competencies: ResumeCompetencyGroup[];
  strongestWork: ResumeCaseStudyLink[];
  roles: ResumeRole[];
  achievements: ResumeAchievement[];
  independent: ResumeIndependentProject[];
  maintained: ResumeMaintainedProject[];
  upstream: ResumeUpstreamProject[];
  openSourceAsOf: string;
  education: EducationEntry[];
  walkthroughs: ResumeWalkthrough[];
}

export const absoluteUrl = (href: string): string =>
  href.startsWith("/") ? `${CANONICAL_URL}${href === "/" ? "" : href}` : href;

export const printUrl = (href: string): string =>
  href.startsWith("/")
    ? `${new URL(CANONICAL_URL).host}${href === "/" ? "" : href}`
    : href.replace(/^https?:\/\//, "").replace(/\/$/, "");

const link = (label: string, href: string): ResumeLink => ({
  label,
  href,
  printUrl: printUrl(href),
});

/** The later of two ISO dates or timestamps, as a calendar date. */
export const latestDate = (...dates: string[]): string =>
  dates
    .map((date) => date.slice(0, 10))
    .sort()
    .at(-1) ?? RESUME_REVIEWED;

/**
 * The resume changes when its selections are reviewed or when the open-source snapshot it
 * reports from is refreshed, so its date is the later of the two.
 */
export const resumeUpdated = (snapshot: Pick<ContributionSnapshot, "fetchedAt">): string =>
  latestDate(RESUME_REVIEWED, snapshot.fetchedAt);

const caseStudyLink = (project: Project): ResumeCaseStudyLink => ({
  ...link(project.caseStudyTitle, `/portfolio/${project.slug}`),
  name: project.name,
  title: project.caseStudyTitle,
});

const presentationLink = (project: Project): ResumeCaseStudyLink => ({
  ...link(project.caseStudyTitle, `/portfolio/${project.slug}/presentation`),
  name: project.name,
  title: project.caseStudyTitle,
});

const caseStudyLines = (project: Project, field: CaseStudyLineRef["field"]): string[] => {
  const cs = project.caseStudy;
  if (field === "outcome") {
    return cs.outcome.filter((outcome) => !isQualifiedOutcome(outcome)) as string[];
  }
  return [...(cs[field] ?? [])];
};

/**
 * Everything the resume refers to by id or by the start of a line, checked against the public
 * projects. A figure on the resume would lose the evidence label it carries on its case study,
 * so a bullet that states one is an error too.
 */
export const resumeModelErrors = (
  projects: readonly Project[] = getOrderedProjects(),
  highlights: readonly ResumeRoleHighlights[] = RESUME_ROLE_HIGHLIGHTS
): string[] => {
  const errors: string[] = [];
  const byId = new Map(projects.map((project) => [project.id, project]));
  const caseStudy = (id: string, at: string) => {
    const project = byId.get(id);
    if (!project) errors.push(`${at}: no project "${id}".`);
    else if (!project.hasDedicatedCaseStudy) errors.push(`${at}: "${id}" has no case study.`);
    return project;
  };

  for (const entry of highlights) {
    const at = `highlights ${entry.experience}`;
    if (!EXPERIENCE.some((role) => role.id === entry.experience)) {
      errors.push(`${at}: no experience entry "${entry.experience}".`);
    }
    if (entry.lines.length < 3 || entry.lines.length > 5) {
      errors.push(`${at}: needs three to five bullets, has ${entry.lines.length}.`);
    }
    const project = caseStudy(entry.project, at);
    if (!project) continue;
    for (const ref of entry.lines) {
      const matches = caseStudyLines(project, ref.field).filter((line) =>
        line.startsWith(ref.startsWith)
      );
      if (matches.length !== 1) {
        errors.push(
          `${at}: ${matches.length} ${ref.field} lines start with "${ref.startsWith}", expected 1.`
        );
      } else if (statesFigure(matches[0])) {
        errors.push(`${at}: "${ref.startsWith}…" states a figure; keep it on the case study.`);
      }
    }
  }
  if (new Set(highlights.map((entry) => entry.experience)).size !== highlights.length) {
    errors.push("highlights: an experience entry is listed twice.");
  }
  RESUME_STRONGEST_WORK.forEach((id) => caseStudy(id, "strongest work"));
  RESUME_ACHIEVEMENTS.forEach((id) => caseStudy(id, "achievements"));
  for (const theme of RESUME_WALKTHROUGH_THEMES) {
    theme.projects.forEach((id) => caseStudy(id, `walkthrough ${theme.id}`));
  }
  for (const id of [RESUME_SPECIALIZATION_CARD, RESUME_COMPLEMENT_CARD]) {
    if (!HIRING_FIT_CARDS.some((card) => card.id === id))
      errors.push(`no hiring-fit card "${id}".`);
  }
  if (
    !ABOUT_PARAGRAPHS.some((paragraph) => paragraph.startsWith(RESUME_SUMMARY_ABOUT_STARTS_WITH))
  ) {
    errors.push(`summary: no about paragraph starts with "${RESUME_SUMMARY_ABOUT_STARTS_WITH}".`);
  }
  return errors;
};

const MODEL_ERRORS = resumeModelErrors();
if (MODEL_ERRORS.length > 0) throw new Error(MODEL_ERRORS.join("\n"));

const lineFor = (project: Project, ref: CaseStudyLineRef): string =>
  caseStudyLines(project, ref.field).find((line) => line.startsWith(ref.startsWith)) as string;

const hiringCard = (id: string) => {
  const card = HIRING_FIT_CARDS.find((entry) => entry.id === id);
  if (!card) throw new Error(`No hiring-fit card "${id}".`);
  return card;
};

export const buildResume = (snapshot: ContributionSnapshot = CONTRIBUTION_SNAPSHOT): Resume => {
  const projects = getOrderedProjects();
  const project = (id: string) => projects.find((entry) => entry.id === id) as Project;
  const contactLink = (label: string) => LINKS.find((entry) => entry.label === label);

  const roles = EXPERIENCE.map((entry): ResumeRole => {
    const highlights = RESUME_ROLE_HIGHLIGHTS.find((item) => item.experience === entry.id);
    const source = highlights ? project(highlights.project) : null;
    return {
      id: entry.id,
      organization: entry.organization,
      role: entry.role,
      period: entry.period,
      summary: highlights ? null : entry.summary,
      bullets: highlights && source ? highlights.lines.map((ref) => lineFor(source, ref)) : [],
      caseStudy: source ? caseStudyLink(source) : null,
    };
  });

  const experienceIds = new Set(EXPERIENCE.map((entry) => entry.id));
  const independent = projects
    .filter(
      (entry) =>
        entry.classification === "independent-product" &&
        entry.hasDedicatedCaseStudy &&
        !experienceIds.has(entry.id)
    )
    .map((entry): ResumeIndependentProject => ({
      id: entry.id,
      name: entry.name,
      role: entry.role,
      context: entry.employerContext,
      outcome: entry.indexOutcome,
      live: entry.liveLinks[0] ? link(entry.liveLinks[0].label, entry.liveLinks[0].href) : null,
      caseStudy: caseStudyLink(entry),
    }));

  const maintainedRepositories = new Map(
    snapshot.repositories
      .filter((repository) => repository.role === "maintained")
      .map((repository) => [repository.url, repository])
  );
  const maintained = MAINTAINED_REPOSITORIES.flatMap((name): ResumeMaintainedProject[] => {
    const repository = maintainedRepositories.get(`https://github.com/${name}`);
    if (!repository) return [];
    const title = name.split("/")[1];
    const release = repository.latestRelease;
    return [
      {
        title,
        summary: MAINTAINED_TOOL_SUMMARIES[name],
        repository: link(`${title} on GitHub`, repository.url),
        release: release
          ? { tag: release.tag, date: release.publishedAt.slice(0, 10), href: release.url }
          : null,
      },
    ];
  });

  const views = buildContributionViews(snapshot);
  const upstream = OPEN_SOURCE_UPSTREAM_PROJECTS.filter((entry) => !entry.offResume).map(
    (entry): ResumeUpstreamProject => {
      const pulls = snapshot.contributions.filter(
        (contribution) => contribution.repository === entry.repository && contribution.kind === "pr"
      );
      return {
        title: entry.title,
        role: upstreamRole(entry, views),
        repository: link(`${entry.title} on GitHub`, `https://github.com/${entry.repository}`),
        merged: pulls.filter((pull) => pull.status === "merged").length,
        open: pulls.filter((pull) => pull.status === "open").length,
        highlight: entry.resumeLine
          ? {
              text: entry.resumeLine,
              pulls: featuredPulls(entry, views).map(({ pull }) => ({
                link: link(`#${pull.number}`, pull.url),
                release: pull.release?.tag ?? null,
              })),
            }
          : null,
      };
    }
  );

  const specialization = hiringCard(RESUME_SPECIALIZATION_CARD);
  const complement = hiringCard(RESUME_COMPLEMENT_CARD);
  const linkedIn = contactLink("LinkedIn");
  const gitHub = contactLink("GitHub");
  const booking = contactLink("Book a call");

  return {
    name: SITE_NAME,
    headline: TAGLINE,
    location: LOCATION,
    availability: CONTACT_AVAILABILITY,
    updated: resumeUpdated(snapshot),
    site: link(new URL(CANONICAL_URL).host, CANONICAL_URL),
    contact: [linkedIn, gitHub, booking]
      .filter((entry): entry is (typeof LINKS)[number] => Boolean(entry))
      .map((entry) => ({ label: entry.label, href: entry.href, printUrl: entry.value })),
    summary: [
      SITE_META_DESCRIPTION,
      ABOUT_PARAGRAPHS.find((paragraph) =>
        paragraph.startsWith(RESUME_SUMMARY_ABOUT_STARTS_WITH)
      ) as string,
    ],
    specialization: { title: specialization.title, depth: specialization.depth },
    complement: { title: complement.title, depth: complement.depth },
    competencies: HIRING_FIT_CARDS.map((card) => ({
      id: card.id,
      title: card.title,
      items: card.body.split(", "),
    })),
    strongestWork: RESUME_STRONGEST_WORK.map((id) => caseStudyLink(project(id))),
    roles,
    achievements: RESUME_ACHIEVEMENTS.map((id) => ({
      id,
      text: project(id).indexOutcome,
      caseStudy: caseStudyLink(project(id)),
    })),
    independent,
    maintained,
    upstream,
    openSourceAsOf: snapshot.fetchedAt.slice(0, 10),
    education: EDUCATION,
    walkthroughs: RESUME_WALKTHROUGH_THEMES.map((theme) => ({
      id: theme.id,
      title: theme.title,
      items: theme.projects.map((id) => presentationLink(project(id))),
    })),
  };
};
