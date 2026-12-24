import { AI_LAB_NAV } from "data/aiLab/nav";
import { ARCHITECTURE_LAB_NAV } from "data/architectureLab/nav";
import {
  BREADCRUMB_ENGINEERING_PRINCIPLES_LABEL,
  BREADCRUMB_ENGINEERING_QUALITY_LABEL,
  BREADCRUMB_HOME_LABEL,
  BREADCRUMB_NOW_LABEL,
  BREADCRUMB_OPEN_SOURCE_LABEL,
  BREADCRUMB_PORTFOLIO_LABEL,
  BREADCRUMB_RESUME_LABEL,
  BREADCRUMB_WRITING_LABEL,
} from "data/breadcrumbs";
import { COMPONENT_DOCS } from "data/designSystem/components";
import { DESIGN_SYSTEM_LAB_SLUG } from "data/designSystem/lab";
import { DESIGN_SYSTEM_LAB_NAV, componentReferenceId } from "data/designSystem/nav";
import {
  ENGINEERING_PRINCIPLES_META_DESCRIPTION,
  ENGINEERING_PRINCIPLES_SECTIONS,
} from "data/engineeringPrinciples";
import { EXPERIENCE } from "data/experience";
import { LINKS } from "data/links";
import { NOW_META_DESCRIPTION } from "data/now";
import {
  OPEN_SOURCE_META_DESCRIPTION,
  OPEN_SOURCE_PROJECTS,
  OPEN_SOURCE_UPSTREAM_PROJECTS,
  openSourceProjectSlug,
} from "data/openSourcePage";
import { PERFORMANCE_LAB_NAV } from "data/performanceLab/nav";
import {
  type LabNavItem,
  PLAYGROUND_LABS,
  PLAYGROUND_META_DESCRIPTION,
  PLAYGROUND_PAGE_LABEL,
  PLAYGROUND_PATH,
} from "data/playground";
import type { Project } from "data/projects";
import { PORTFOLIO_META_DESCRIPTION } from "data/projects";
import { QUALITY_META_DESCRIPTION, QUALITY_PATH, QUALITY_SECTIONS } from "data/quality";
import { RESUME_META_DESCRIPTION, RESUME_PATH, RESUME_PDF_PATH, resumeRoleId } from "data/resume";
import { RESUME_FR_META_DESCRIPTION, RESUME_FR_PATH } from "data/resumeFr";
import {
  SEARCH_CONTACT_TITLE,
  SEARCH_PAGE_KEYWORDS,
  SEARCH_RESUME_FR_TITLE,
  SEARCH_RESUME_PDF_TITLE,
  searchLabDetail,
} from "data/search";
import { SITE_META_DESCRIPTION } from "data/site";
import { VISUALIZATION_LAB_NAV } from "data/visualizationLab/nav";
import { WRITING_INDEX_DESCRIPTION } from "data/writing";
import type { ContributionView } from "utils/contributions";
import type { PostMeta } from "utils/posts";
import type { SearchEntry } from "utils/searchRank";

/** Each lab's section index, keyed by its slug in PLAYGROUND_LABS. */
export const LAB_NAVS: Readonly<Record<string, readonly LabNavItem[]>> = {
  "design-system": DESIGN_SYSTEM_LAB_NAV,
  architecture: ARCHITECTURE_LAB_NAV,
  performance: PERFORMANCE_LAB_NAV,
  ai: AI_LAB_NAV,
  visualization: VISUALIZATION_LAB_NAV,
};

const page = (href: string, title: string, detail: string): SearchEntry => ({
  group: "pages",
  title,
  href,
  detail,
  keywords: SEARCH_PAGE_KEYWORDS[href],
});

const flattenNav = (items: readonly LabNavItem[]): LabNavItem[] =>
  items.flatMap((item) => [item, ...flattenNav(item.children ?? [])]);

export interface SearchIndexSources {
  projects: readonly Project[];
  posts: readonly PostMeta[];
  contributions: readonly ContributionView[];
}

export const buildSearchIndex = ({
  projects,
  posts,
  contributions,
}: SearchIndexSources): SearchEntry[] => [
  page("/", BREADCRUMB_HOME_LABEL, SITE_META_DESCRIPTION),
  page("/portfolio", BREADCRUMB_PORTFOLIO_LABEL, PORTFOLIO_META_DESCRIPTION),
  page(RESUME_PATH, BREADCRUMB_RESUME_LABEL, RESUME_META_DESCRIPTION),
  {
    group: "pages",
    title: SEARCH_RESUME_PDF_TITLE,
    href: RESUME_PDF_PATH,
    keywords: SEARCH_PAGE_KEYWORDS[RESUME_PATH],
  },
  page(RESUME_FR_PATH, SEARCH_RESUME_FR_TITLE, RESUME_FR_META_DESCRIPTION),
  page("/open-source", BREADCRUMB_OPEN_SOURCE_LABEL, OPEN_SOURCE_META_DESCRIPTION),
  page("/writing", BREADCRUMB_WRITING_LABEL, WRITING_INDEX_DESCRIPTION),
  page(
    "/engineering-principles",
    BREADCRUMB_ENGINEERING_PRINCIPLES_LABEL,
    ENGINEERING_PRINCIPLES_META_DESCRIPTION
  ),
  page(QUALITY_PATH, BREADCRUMB_ENGINEERING_QUALITY_LABEL, QUALITY_META_DESCRIPTION),
  page("/now", BREADCRUMB_NOW_LABEL, NOW_META_DESCRIPTION),
  page(PLAYGROUND_PATH, PLAYGROUND_PAGE_LABEL, PLAYGROUND_META_DESCRIPTION),
  page("/#contact", SEARCH_CONTACT_TITLE, LINKS.map((link) => link.label).join(", ")),

  ...projects.map((project): SearchEntry => ({
    group: "case-studies",
    title: project.name,
    href: `/portfolio/${project.slug}`,
    detail: project.cardProblem,
    keywords: [project.caseStudyTitle, project.role, ...project.capabilityTags].join(" "),
  })),

  ...posts.map((post): SearchEntry => ({
    group: "writing",
    title: post.title,
    href: `/writing/${post.slug}`,
    detail: post.excerpt,
    keywords: post.tags?.join(" "),
  })),

  ...OPEN_SOURCE_PROJECTS.map((project): SearchEntry => ({
    group: "open-source",
    title: project.title,
    href: `/open-source#${openSourceProjectSlug(project.title)}`,
    detail: project.summary,
    keywords: project.format,
  })),
  ...OPEN_SOURCE_UPSTREAM_PROJECTS.filter((project) => !project.timelineOnly).map(
    (project): SearchEntry => ({
      group: "open-source",
      title: project.title,
      href: `/open-source#${openSourceProjectSlug(project.title)}`,
      detail: project.summary,
      keywords: `${project.repository} ${project.role}`,
    })
  ),

  ...contributions.map((contribution): SearchEntry => ({
    group: "contributions",
    title: contribution.title,
    href: `/open-source#${contribution.anchor}`,
    detail: `${contribution.repositoryLabel} #${contribution.number} · ${contribution.statusLabel}`,
    keywords: `${contribution.repository} ${contribution.kindLabel}`,
  })),

  ...EXPERIENCE.map((entry): SearchEntry => ({
    group: "experience",
    title: entry.organization,
    href: `${RESUME_PATH}#${resumeRoleId(entry.id)}`,
    detail: `${entry.role} · ${entry.period}`,
    keywords: entry.summary,
  })),

  ...PLAYGROUND_LABS.flatMap((lab): SearchEntry[] => [
    {
      group: "playground",
      title: searchLabDetail(lab.title),
      href: lab.href,
      detail: lab.summary,
      keywords: lab.covers.join(" "),
    },
    ...flattenNav(LAB_NAVS[lab.slug] ?? []).map((item): SearchEntry => ({
      group: "playground",
      title: item.label,
      href: `${lab.href}#${item.id}`,
      detail: searchLabDetail(lab.title),
    })),
  ]),

  ...COMPONENT_DOCS.map((doc): SearchEntry => ({
    group: "components",
    title: doc.name,
    href: `${PLAYGROUND_PATH}/${DESIGN_SYSTEM_LAB_SLUG}#${componentReferenceId(doc.id)}`,
    detail: doc.summary,
    keywords: doc.group,
  })),

  ...Object.values(QUALITY_SECTIONS).map((section): SearchEntry => ({
    group: "sections",
    title: section.title,
    href: `${QUALITY_PATH}#${section.id}`,
    detail: BREADCRUMB_ENGINEERING_QUALITY_LABEL,
  })),
  ...ENGINEERING_PRINCIPLES_SECTIONS.map((section): SearchEntry => ({
    group: "sections",
    title: section.title,
    href: `/engineering-principles#${section.id}`,
    detail: BREADCRUMB_ENGINEERING_PRINCIPLES_LABEL,
  })),
];
