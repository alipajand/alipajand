import type {
  CaseStudySectionKey,
  Project,
  ProjectAdvisory,
  ProjectArchitecture,
  ProjectCodeExcerpt,
  ProjectConsideration,
  ProjectDecision,
  ProjectEngineeringArea,
  ProjectFigure,
  ProjectLink,
  ProjectOutcome,
  ProjectReleaseEvidence,
  ProjectRoadmap,
  ProjectSimulation,
  ReviewSample,
} from "data/projects";
import {
  PROJECT_CASE_STUDY_SECTION_ADVISORIES,
  PROJECT_CASE_STUDY_SECTION_ARCHITECTURE,
  PROJECT_CASE_STUDY_SECTION_CONSTRAINTS,
  PROJECT_CASE_STUDY_SECTION_CONTEXT,
  PROJECT_CASE_STUDY_SECTION_ENGINEERING,
  PROJECT_CASE_STUDY_SECTION_EVIDENCE,
  PROJECT_CASE_STUDY_SECTION_IMPROVE,
  PROJECT_CASE_STUDY_SECTION_LESSONS,
  PROJECT_CASE_STUDY_SECTION_OUTCOME,
  PROJECT_CASE_STUDY_SECTION_PROBLEM,
  PROJECT_CASE_STUDY_SECTION_RELEASE,
  PROJECT_CASE_STUDY_SECTION_ROADMAP,
  PROJECT_CASE_STUDY_SECTION_SIMULATION,
  PROJECT_CASE_STUDY_SECTION_TECHNICAL_DECISIONS,
  PROJECT_CASE_STUDY_SECTION_TECHNICAL_EVIDENCE,
  PROJECT_CASE_STUDY_SECTION_TESTING,
  PROJECT_CASE_STUDY_SECTION_UX_DECISIONS,
  PROJECT_CASE_STUDY_SECTION_WHAT_I_BUILT,
  PROJECT_MY_ROLE_HEADING,
  PROJECT_SECTION_RELATED_HEADING,
  projectConsiderationsTitle,
} from "data/projectsUi";
import type { CompareDiagramSpec, FlowDiagramSpec, LayersDiagramSpec } from "utils/diagramBlocks";

export type CaseSectionBody =
  | { kind: "lead"; text: string }
  | { kind: "items"; items: string[]; layout: "rows" | "cells" }
  | { kind: "engineering"; areas: ProjectEngineeringArea[] }
  | { kind: "decisions"; decisions: ProjectDecision[] }
  | { kind: "evidence"; intro?: string; figures: ProjectFigure[]; sample?: ReviewSample }
  | { kind: "architecture"; architecture: ProjectArchitecture }
  | { kind: "considerations"; items: ProjectConsideration[] }
  | { kind: "technical-evidence"; code: ProjectCodeExcerpt[]; sources: ProjectLink[] }
  | { kind: "outcome"; items: ProjectOutcome[] }
  | { kind: "related"; links: ProjectLink[] }
  | { kind: "simulation"; simulation: ProjectSimulation }
  | { kind: "advisories"; advisories: ProjectAdvisory[] }
  | { kind: "release"; items: ProjectReleaseEvidence[] }
  | { kind: "roadmap"; roadmap: ProjectRoadmap };

export interface CaseSectionModel {
  id: string;
  legacyId: string;
  title: string;
  body: CaseSectionBody;
  diagrams: Array<LayersDiagramSpec | CompareDiagramSpec>;
  flow?: FlowDiagramSpec;
}

const SECTION_ID: Partial<Record<CaseStudySectionKey, string>> = { "ux-decisions": "ux" };

const sectionIdFor = (key: CaseStudySectionKey) => SECTION_ID[key] ?? key;

const LEGACY_SECTION_KEY: Readonly<Record<string, string>> = { ux: "ux-decisions" };

export const legacySectionId = (projectId: string, id: string): string =>
  `${projectId}-${LEGACY_SECTION_KEY[id] ?? id}`;

export const legacyTitleId = (projectId: string): string => `${projectId}-heading`;

const rows = (items: readonly string[] | undefined): CaseSectionBody | null =>
  items?.length ? { kind: "items", items: [...items], layout: "rows" } : null;

/**
 * `related` is resolved by the route, which can read published posts and the contribution
 * snapshot; without it the section falls back to the project's own links.
 */
export const buildCaseSections = (
  project: Project,
  related: readonly ProjectLink[] = [...project.relatedLinks, ...project.liveLinks]
): CaseSectionModel[] => {
  const cs = project.caseStudy;
  const evidence = cs.interfaceEvidence ?? [];
  const considerations = cs.considerations ?? [];

  const candidates: Array<{ id: string; title: string; body: CaseSectionBody | null }> = [
    {
      id: "context",
      title: PROJECT_CASE_STUDY_SECTION_CONTEXT,
      body: cs.context ? { kind: "lead", text: cs.context } : null,
    },
    {
      id: "problem",
      title: PROJECT_CASE_STUDY_SECTION_PROBLEM,
      body: cs.problem ? { kind: "lead", text: cs.problem } : null,
    },
    {
      id: "role",
      title: PROJECT_MY_ROLE_HEADING,
      body: cs.myRole.length ? { kind: "items", items: cs.myRole, layout: "rows" } : null,
    },
    {
      id: "constraints",
      title: PROJECT_CASE_STUDY_SECTION_CONSTRAINTS,
      body: rows(cs.constraints),
    },
    {
      id: "architecture",
      title: PROJECT_CASE_STUDY_SECTION_ARCHITECTURE,
      body: cs.architecture?.diagrams.length
        ? { kind: "architecture", architecture: cs.architecture }
        : null,
    },
    {
      id: "simulation",
      title: PROJECT_CASE_STUDY_SECTION_SIMULATION,
      body: cs.simulation ? { kind: "simulation", simulation: cs.simulation } : null,
    },
    {
      id: "built",
      title: PROJECT_CASE_STUDY_SECTION_WHAT_I_BUILT,
      body: cs.whatIBuilt.length ? { kind: "items", items: cs.whatIBuilt, layout: "cells" } : null,
    },
    {
      id: "engineering",
      title: PROJECT_CASE_STUDY_SECTION_ENGINEERING,
      body: cs.engineeringAreas?.length
        ? { kind: "engineering", areas: cs.engineeringAreas }
        : null,
    },
    {
      id: "technical-decisions",
      title: PROJECT_CASE_STUDY_SECTION_TECHNICAL_DECISIONS,
      body: cs.technicalDecisions.length
        ? { kind: "decisions", decisions: cs.technicalDecisions }
        : null,
    },
    {
      id: "ux",
      title: PROJECT_CASE_STUDY_SECTION_UX_DECISIONS,
      body: cs.uxDecisions.length ? { kind: "items", items: cs.uxDecisions, layout: "rows" } : null,
    },
    {
      id: "considerations",
      title: projectConsiderationsTitle(considerations.map(({ area }) => area)),
      body: considerations.length ? { kind: "considerations", items: considerations } : null,
    },
    {
      id: "advisories",
      title: PROJECT_CASE_STUDY_SECTION_ADVISORIES,
      body: cs.advisories?.length ? { kind: "advisories", advisories: cs.advisories } : null,
    },
    {
      id: "testing",
      title: PROJECT_CASE_STUDY_SECTION_TESTING,
      body: rows(cs.testingStrategy),
    },
    {
      id: "release",
      title: PROJECT_CASE_STUDY_SECTION_RELEASE,
      body: cs.releaseEvidence?.length ? { kind: "release", items: cs.releaseEvidence } : null,
    },
    {
      id: "evidence",
      title: PROJECT_CASE_STUDY_SECTION_EVIDENCE,
      body:
        evidence.length > 1 || cs.reviewSample
          ? {
              kind: "evidence",
              intro: cs.interfaceEvidenceIntro,
              figures: evidence.slice(1),
              sample: cs.reviewSample,
            }
          : null,
    },
    {
      id: "technical-evidence",
      title: PROJECT_CASE_STUDY_SECTION_TECHNICAL_EVIDENCE,
      body:
        cs.codeEvidence?.length || cs.sources?.length
          ? { kind: "technical-evidence", code: cs.codeEvidence ?? [], sources: cs.sources ?? [] }
          : null,
    },
    {
      id: "outcome",
      title: PROJECT_CASE_STUDY_SECTION_OUTCOME,
      body: cs.outcome.length ? { kind: "outcome", items: cs.outcome } : null,
    },
    {
      id: "roadmap",
      title: PROJECT_CASE_STUDY_SECTION_ROADMAP,
      body: cs.roadmap ? { kind: "roadmap", roadmap: cs.roadmap } : null,
    },
    {
      id: "lessons",
      title: PROJECT_CASE_STUDY_SECTION_LESSONS,
      body: rows(cs.lessons),
    },
    {
      id: "improve",
      title: PROJECT_CASE_STUDY_SECTION_IMPROVE,
      body: rows(cs.nextImprovements),
    },
    {
      id: "related",
      title: PROJECT_SECTION_RELATED_HEADING,
      body: related.length ? { kind: "related", links: [...related] } : null,
    },
  ];

  const sections: CaseSectionModel[] = candidates.flatMap(({ id, title, body }) =>
    body ? [{ id, legacyId: legacySectionId(project.id, id), title, body, diagrams: [] }] : []
  );

  for (const { section, spec } of cs.diagrams ?? []) {
    const target = sections.find((s) => s.id === sectionIdFor(section));
    if (!target) continue;
    if (spec.type === "flow") target.flow = spec;
    else target.diagrams.push(spec);
  }
  return sections;
};

export const hostOf = (href: string): string => href.replace(/^https?:\/\/|\/$/g, "");

export const figureHost = (project: Project, figure: ProjectFigure): string =>
  figure.host ?? (project.liveLinks[0] ? hostOf(project.liveLinks[0].href) : project.name);
