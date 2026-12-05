import type { ProjectConsiderationArea } from "data/projects";

export const PROJECT_MY_ROLE_HEADING = "My role";

export const PROJECT_SECTION_LINK_BACK = "Back to all case studies";

export const PROJECT_SECTION_RELATED_HEADING = "Related work";

export const PROJECT_CASE_STUDY_SECTION_CONTEXT = "Context";

export const PROJECT_CASE_STUDY_SECTION_PROBLEM = "Problem";

export const PROJECT_CASE_STUDY_SECTION_WHAT_I_BUILT = "What I built";

export const PROJECT_CASE_STUDY_SECTION_ENGINEERING = "Engineering, layer by layer";

export const PROJECT_CASE_STUDY_SECTION_TECHNICAL_DECISIONS = "Technical decisions";

export const PROJECT_CASE_STUDY_SECTION_UX_DECISIONS = "UX and detail decisions";

export const PROJECT_CASE_STUDY_SECTION_OUTCOME = "Outcome";

export const PROJECT_CASE_STUDY_SECTION_IMPROVE = "What I would improve";

export const PROJECT_CASE_STUDY_SECTION_EVIDENCE = "Interface evidence";

export const PROJECT_CASE_STUDY_SECTION_CONSTRAINTS = "Constraints";

export const PROJECT_CASE_STUDY_SECTION_ARCHITECTURE = "System design";

export const PROJECT_CASE_STUDY_SECTION_TESTING = "Testing and verification";

export const PROJECT_CASE_STUDY_SECTION_TECHNICAL_EVIDENCE = "Technical evidence";

export const PROJECT_CASE_STUDY_SECTION_LESSONS = "Lessons";

export const PROJECT_CASE_STUDY_SECTION_SIMULATION = "Planner simulation";

export const PROJECT_CASE_STUDY_SECTION_ADVISORIES = "Security advisories";

export const PROJECT_CASE_STUDY_SECTION_RELEASE = "Release engineering";

export const PROJECT_CASE_STUDY_SECTION_ROADMAP = "Released and planned";

export const PROJECT_ADVISORY_LABELS = {
  affected: "Affected",
  fixedIn: "Fixed in",
  issueClass: "Class",
  impact: "Impact",
  fix: "Fix",
  verification: "Verified by",
} as const;

export const projectAdvisoryMeta = (severity: string, published: string): string =>
  `${severity[0].toUpperCase()}${severity.slice(1)} severity · published ${published}`;

export const projectAdvisoryLinkLabel = (id: string): string => `Read ${id} on GitHub`;

export const PROJECT_RELEASE_SOURCE_LABEL = "Evidence";

export const projectRoadmapReleasedLabel = (release: string): string => `In ${release}`;

export const PROJECT_ROADMAP_PLANNED_LABEL = "Planned, not released";

export const PROJECT_ROADMAP_SOURCE_LABEL = "Source";

export const PROJECT_CONSIDERATION_LABELS: Record<ProjectConsiderationArea, string> = {
  security: "Security",
  privacy: "Privacy",
  accessibility: "Accessibility",
};

const CONSIDERATION_ORDER: readonly ProjectConsiderationArea[] = [
  "security",
  "privacy",
  "accessibility",
];

export const projectConsiderationsTitle = (areas: readonly ProjectConsiderationArea[]): string => {
  const [first, ...rest] = CONSIDERATION_ORDER.filter((area) => areas.includes(area)).map(
    (area, index) =>
      index === 0
        ? PROJECT_CONSIDERATION_LABELS[area]
        : PROJECT_CONSIDERATION_LABELS[area].toLowerCase()
  );
  if (!first) return "";
  if (rest.length === 0) return first;
  return `${[first, ...rest.slice(0, -1)].join(", ")} and ${rest.at(-1)}`;
};

export const PROJECT_CODE_SOURCES_LABEL = "Public sources";

export const PROJECT_CODE_SOURCE_PREFIX = "Source:";

export const PROJECT_CODE_LANGUAGE_LABELS = { typescript: "TypeScript" } as const;

export const projectCodeRegionLabel = (title: string): string => `Code: ${title}`;

export const PROJECT_DECISION_LABEL = "Decision";

export const PROJECT_DECISION_WHY_LABEL = "Why";

export const PROJECT_DECISION_TRADE_OFF_LABEL = "Trade-off";

export const PROJECT_DECISION_RESULT_LABEL = "Result";

export const PROJECT_DECISION_ALTERNATIVES_LABEL = "Alternatives considered";

export const projectCaseStudyTocAriaLabel = (projectName: string): string =>
  `Table of contents for ${projectName}`;

export const projectLiveLinksAriaLabel = (projectName: string): string =>
  `${projectName} live links`;

export const PORTFOLIO_PROFILE_LINKS_ARIA_LABEL = "Email, profiles, and booking";

export const PORTFOLIO_PROFILE_LINK_LABELS = [
  "Email",
  "GitHub",
  "LinkedIn",
  "Book a call",
] as const;

export const PROJECT_BREADCRUMB_ARIA_LABEL = "Breadcrumb";

export const PROJECT_FACT_ROLE_LABEL = "Role";

export const PROJECT_FACT_TIMEFRAME_LABEL = "Timeframe";

export const PROJECT_FACT_STACK_LABEL = "Stack";

export const PROJECT_PAGER_ARIA_LABEL = "Case studies";

export const PROJECT_PAGER_INDEX_EYEBROW = "[ Index ]";

export const PROJECT_PAGER_NEXT_EYEBROW = "[ Next case study ]";

export const PROJECT_FIGURE_ENLARGE_LABEL = "Enlarge";

export const PROJECT_FIGURE_CLOSE_LABEL = "Close";

export const projectRelatedLinksAriaLabel = (projectName: string): string =>
  `${projectName} related work`;

export const projectFlowEyebrow = (sectionTitle: string): string => `Diagram · ${sectionTitle}`;

export const projectFlowBandLabel = (sectionTitle: string): string => `${sectionTitle} diagram`;

export const relatedContributionLabel = ({
  repositoryLabel,
  number,
  title,
}: {
  repositoryLabel: string;
  number: number;
  title: string;
}): string => `${repositoryLabel} #${number}: ${title}`;

export const projectRelatedKind = (href: string): string => {
  if (href.startsWith("/writing")) return "Writing";
  if (href.startsWith("/open-source")) return "Open source contribution";
  if (href.startsWith("/portfolio")) return "Case study";
  return "Page";
};

export const PRESENTATION_LINK_LABEL = "Presentation view";

export const PRESENTATION_EYEBROW = "[ Presentation ]";

export const PRESENTATION_BACK_LABEL = "Back to the case study";

export const PRESENTATION_STEP_TITLES = {
  problem: "Problem",
  architecture: "Architecture",
  decisions: "Decisions",
  implementation: "Implementation",
  outcome: "Outcome",
} as const;

export const PRESENTATION_STEPS_LABEL = "Steps";

export const PRESENTATION_PREVIOUS_LABEL = "Previous step";

export const PRESENTATION_NEXT_LABEL = "Next step";

export const PRESENTATION_KEYS_HINT =
  "Left and right arrows or Page Up and Page Down move between steps. Home and End jump to the first and last.";

export const PRESENTATION_CONTEXT_LABEL = "Context";

export const PRESENTATION_CONSTRAINTS_LABEL = "Constraints";

export const PRESENTATION_TESTING_LABEL = "Testing and verification";

export const PRESENTATION_LESSONS_LABEL = "Lessons";

export const presentationStepStatus = (index: number, total: number): string =>
  `${String(index + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;

export const presentationStepAnnouncement = (index: number, total: number, title: string): string =>
  `Step ${index + 1} of ${total}: ${title}`;

export const presentationMetaTitle = (projectName: string): string =>
  `${projectName} — Presentation view · Ali Pajand`;
