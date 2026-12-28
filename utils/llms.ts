import { ABOUT_PARAGRAPHS } from "data/about";
import { EDUCATION, EDUCATION_HEADING, EXPERIENCE, EXPERIENCE_HEADING } from "data/experience";
import {
  ENGINEERING_PRINCIPLES_LEDE,
  ENGINEERING_PRINCIPLES_META_DESCRIPTION,
  ENGINEERING_PRINCIPLES_SECTIONS,
} from "data/engineeringPrinciples";
import { HOMEPAGE_HERO_FOCUS, HOMEPAGE_HERO_INTRO } from "data/homepage";
import { CONTACT_FORM_LABEL, CONTACT_FORM_PATH } from "data/contact";
import { LINKS } from "data/links";
import { NOW_META_DESCRIPTION, NOW_UPDATED } from "data/now";
import {
  OPEN_SOURCE_INSTALL_NOTE,
  OPEN_SOURCE_META_DESCRIPTION,
  OPEN_SOURCE_PROJECTS,
  OPEN_SOURCE_UPSTREAM_HEADING,
  OPEN_SOURCE_UPSTREAM_PROJECTS,
  openSourceFreshnessLabel,
  openSourceReleaseHeading,
  openSourceReleaseLabel,
  openSourceUpstreamRepositoryUrl,
} from "data/openSourcePage";
import { EVIDENCE_LABELS } from "data/evidence";
import type { Project, ProjectOutcome } from "data/projects";
import { PORTFOLIO_META_DESCRIPTION, PORTFOLIO_PROFILE_DETAILS } from "data/projects";
import { PLAYGROUND_LABS, PLAYGROUND_META_DESCRIPTION, PLAYGROUND_PATH } from "data/playground";
import { QUALITY_META_DESCRIPTION, QUALITY_PATH } from "data/quality";
import { RESUME_META_DESCRIPTION, RESUME_PATH, RESUME_PDF_PATH } from "data/resume";
import {
  CANONICAL_URL,
  KEYWORDS,
  PERSON_SCHEMA_JOB_TITLE,
  SITE_META_DESCRIPTION,
  SITE_NAME,
} from "data/site";
import { WRITING_INDEX_DESCRIPTION } from "data/writing";
import {
  buildContributionViews,
  CONTRIBUTION_SNAPSHOT,
  formatSnapshotTime,
  upstreamRole,
} from "utils/contributions";
import { buildNowSections } from "utils/now";
import type { PostMeta } from "utils/posts";

export const LLMS_TXT_PATH = "/llms.txt";
export const LLMS_FULL_TXT_PATH = "/llms-full.txt";

const bulletList = (items: readonly string[]): string =>
  items.map((item) => `- ${item}`).join("\n");

const outcomeLine = (outcome: ProjectOutcome): string =>
  typeof outcome === "string"
    ? outcome
    : `${outcome.text} (${EVIDENCE_LABELS[outcome.evidence.kind]}: ${outcome.evidence.source})`;

const caseStudyUrl = (project: Project): string => `${CANONICAL_URL}/portfolio/${project.slug}`;

const postUrl = (post: PostMeta): string => `${CANONICAL_URL}/writing/${post.slug}`;

const contactLines = (): string =>
  [
    ...LINKS.map((link) => `- ${link.label}: ${link.href}`),
    `- ${CONTACT_FORM_LABEL}: ${CANONICAL_URL}${CONTACT_FORM_PATH}`,
  ].join("\n");

export const buildLlmsTxt = ({
  projects,
  posts,
}: {
  projects: Project[];
  posts: PostMeta[];
}): string => {
  const caseStudies = projects
    .map(
      (project) => `- [${project.caseStudyTitle}](${caseStudyUrl(project)}): ${project.cardProblem}`
    )
    .join("\n");

  const openSource = [
    ...OPEN_SOURCE_PROJECTS.map(
      (project) => `- [${project.title}](${project.repositoryUrl}): ${project.summary}`
    ),
    ...OPEN_SOURCE_UPSTREAM_PROJECTS.map(
      (project) =>
        `- [${project.title}](${openSourceUpstreamRepositoryUrl(project)}): ${project.summary}`
    ),
  ].join("\n");

  const writing = posts
    .map((post) => `- [${post.title}](${postUrl(post)}): ${post.seoDescription ?? post.excerpt}`)
    .join("\n");

  return [
    `# ${SITE_NAME}`,
    "",
    `> ${SITE_META_DESCRIPTION}`,
    "",
    `${SITE_NAME} is a ${PERSON_SCHEMA_JOB_TITLE}. ${PORTFOLIO_PROFILE_DETAILS}`,
    "",
    `Focus areas: ${KEYWORDS.join(", ")}.`,
    "",
    "## Pages",
    "",
    `- [Home](${CANONICAL_URL}/): ${HOMEPAGE_HERO_FOCUS.join(", ")}.`,
    `- [Portfolio](${CANONICAL_URL}/portfolio): ${PORTFOLIO_META_DESCRIPTION}`,
    `- [Resume](${CANONICAL_URL}${RESUME_PATH}): ${RESUME_META_DESCRIPTION} PDF: ${CANONICAL_URL}${RESUME_PDF_PATH}`,
    `- [Open source](${CANONICAL_URL}/open-source): ${OPEN_SOURCE_META_DESCRIPTION}`,
    `- [Engineering principles](${CANONICAL_URL}/engineering-principles): ${ENGINEERING_PRINCIPLES_META_DESCRIPTION}`,
    `- [Engineering quality](${CANONICAL_URL}${QUALITY_PATH}): ${QUALITY_META_DESCRIPTION}`,
    `- [Writing](${CANONICAL_URL}/writing): ${WRITING_INDEX_DESCRIPTION}`,
    `- [Now](${CANONICAL_URL}/now): ${NOW_META_DESCRIPTION}`,
    `- [Playground](${CANONICAL_URL}${PLAYGROUND_PATH}): ${PLAYGROUND_META_DESCRIPTION}`,
    ...PLAYGROUND_LABS.map(
      (lab) => `  - [${lab.title}](${CANONICAL_URL}${lab.href}): ${lab.summary}`
    ),
    "",
    "## Case studies",
    "",
    caseStudies,
    "",
    "## Open source",
    "",
    openSource,
    "",
    "## Writing",
    "",
    writing,
    "",
    "## Contact",
    "",
    contactLines(),
    "",
    "## Optional",
    "",
    `- [Full text for language models](${CANONICAL_URL}${LLMS_FULL_TXT_PATH}): Case studies, open-source projects, principles, and every article in one plain-text file.`,
    `- [RSS feed](${CANONICAL_URL}/feed.xml): Writing feed.`,
    `- [Sitemap](${CANONICAL_URL}/sitemap.xml): Every indexable URL.`,
    "",
  ].join("\n");
};

const caseStudySection = (project: Project): string => {
  const { caseStudy } = project;
  const decisions = caseStudy.technicalDecisions
    .map(
      (decision) =>
        `- ${decision.decision}\n  - Why: ${decision.why}\n  - Trade-off: ${decision.tradeOff}\n  - Result: ${decision.result}`
    )
    .join("\n");

  return [
    `### ${project.caseStudyTitle}`,
    "",
    `URL: ${caseStudyUrl(project)}`,
    `Context: ${project.employerContext}`,
    `Role: ${project.role}`,
    project.timeframe ? `Timeframe: ${project.timeframe}` : null,
    `Capabilities: ${project.capabilityTags.join(", ")}`,
    "",
    caseStudy.overview,
    "",
    "#### Context",
    "",
    caseStudy.context,
    "",
    "#### Problem",
    "",
    caseStudy.problem,
    "",
    "#### Role",
    "",
    bulletList(caseStudy.myRole),
    "",
    "#### What was built",
    "",
    bulletList(caseStudy.whatIBuilt),
    "",
    ...(caseStudy.engineeringAreas?.length
      ? [
          "#### Engineering, layer by layer",
          "",
          caseStudy.engineeringAreas
            .map(
              (area) =>
                `- ${area.title}\n${area.points.map((point) => `  - ${point.label}: ${point.text}`).join("\n")}`
            )
            .join("\n"),
          "",
        ]
      : []),
    "#### Technical decisions",
    "",
    decisions,
    "",
    "#### UX decisions",
    "",
    bulletList(caseStudy.uxDecisions),
    "",
    "#### Outcome",
    "",
    bulletList(caseStudy.outcome.map(outcomeLine)),
    "",
    "#### Next improvements",
    "",
    bulletList(caseStudy.nextImprovements),
  ]
    .filter((line) => line !== null)
    .join("\n");
};

export const buildLlmsFullTxt = ({
  projects,
  posts,
  getPostMarkdown,
}: {
  projects: Project[];
  posts: PostMeta[];
  getPostMarkdown: (slug: string) => string | null;
}): string => {
  const openSource = OPEN_SOURCE_PROJECTS.map((project) =>
    [
      `### ${project.title}`,
      "",
      `Repository: ${project.repositoryUrl}`,
      `${openSourceReleaseHeading(project)}: ${openSourceReleaseLabel(project)}`,
      `Format: ${project.format}`,
      `Install: ${project.install}`,
      "",
      project.summary,
      "",
      bulletList(project.testedCapabilities),
      "",
      project.contribution,
    ].join("\n")
  ).join("\n\n");

  const contributions = buildContributionViews(CONTRIBUTION_SNAPSHOT);
  const upstream = OPEN_SOURCE_UPSTREAM_PROJECTS.map((project) =>
    [
      `### ${project.title}`,
      "",
      `Repository: ${openSourceUpstreamRepositoryUrl(project)}`,
      `Role: ${upstreamRole(project, contributions)}`,
      `Format: ${project.format}`,
      "",
      project.summary,
      "",
      project.contribution,
      "",
      bulletList(
        contributions
          .filter((contribution) => contribution.repository === project.repository)
          .map(
            (contribution) =>
              `${contribution.kindLabel} #${contribution.number} (${contribution.statusLabel}; ${contribution.dateLine}): ${contribution.title}. ${contribution.url}${
                contribution.curated ? `\n  ${contribution.curated.summary}` : ""
              }`
          )
      ),
    ].join("\n")
  ).join("\n\n");

  const principles = ENGINEERING_PRINCIPLES_SECTIONS.map((section) =>
    [`### ${section.title}`, "", section.paragraphs.join("\n\n")].join("\n")
  ).join("\n\n");

  const now = buildNowSections()
    .map((section) => [`### ${section.title}`, "", bulletList(section.items)].join("\n"))
    .join("\n\n");

  const articles = posts
    .map((post) => {
      const body = getPostMarkdown(post.slug);
      return [
        `### ${post.title}`,
        "",
        `URL: ${postUrl(post)}`,
        `Published: ${post.date}`,
        post.updated ? `Updated: ${post.updated}` : null,
        post.tags?.length ? `Tags: ${post.tags.join(", ")}` : null,
        "",
        body ?? post.excerpt,
      ]
        .filter((line) => line !== null)
        .join("\n");
    })
    .join("\n\n---\n\n");

  return [
    `# ${SITE_NAME} — ${PERSON_SCHEMA_JOB_TITLE}`,
    "",
    `> ${SITE_META_DESCRIPTION}`,
    "",
    `Website: ${CANONICAL_URL}`,
    PORTFOLIO_PROFILE_DETAILS,
    "",
    "## Summary",
    "",
    `${HOMEPAGE_HERO_FOCUS.join(". ")}.`,
    "",
    HOMEPAGE_HERO_INTRO,
    "",
    "## How I work",
    "",
    ABOUT_PARAGRAPHS.join("\n\n"),
    "",
    `## ${EXPERIENCE_HEADING}`,
    "",
    EXPERIENCE.map(
      (entry) => `### ${entry.organization}\n\n${entry.role} · ${entry.period}\n\n${entry.summary}`
    ).join("\n\n"),
    "",
    `## ${EDUCATION_HEADING}`,
    "",
    bulletList(
      EDUCATION.map((entry) => `${entry.degree} · ${entry.period} · ${entry.institution}`)
    ),
    "",
    "## Contact",
    "",
    contactLines(),
    "",
    "## Case studies",
    "",
    projects.map(caseStudySection).join("\n\n"),
    "",
    "## Open source",
    "",
    OPEN_SOURCE_INSTALL_NOTE,
    "",
    openSource,
    "",
    `## ${OPEN_SOURCE_UPSTREAM_HEADING}`,
    "",
    `${openSourceFreshnessLabel(formatSnapshotTime(CONTRIBUTION_SNAPSHOT.fetchedAt))}.`,
    "",
    upstream,
    "",
    "## Engineering principles",
    "",
    ENGINEERING_PRINCIPLES_LEDE,
    "",
    principles,
    "",
    "## Now",
    "",
    `Updated: ${NOW_UPDATED}`,
    "",
    now,
    "",
    "## Writing",
    "",
    articles,
    "",
  ].join("\n");
};
