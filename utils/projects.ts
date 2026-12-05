import { ARCHITECTURE_NOTE_EMPLOYER } from "data/diagrams";
import {
  type CaseStudyDiagram,
  PORTFOLIO_CASE_STUDY_ORDER,
  type Project,
  type ProjectCaseStudy,
  type ProjectClassification,
  type ProjectOutcome,
  PROJECTS,
  type QualifiedOutcome,
} from "data/projects";
import { PUBLIC_PROJECT_OVERRIDES, SUPPRESSED_CLAIMS } from "data/projectsPublication";
import { validateArchitectureDiagram } from "utils/architectureDiagram";

const projectOrder = new Map<string, number>(
  PORTFOLIO_CASE_STUDY_ORDER.map((id, index) => [id, index])
);

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const figurePattern = (figure: string) => new RegExp(`(^|[^\\d.])${escapeRegExp(figure)}`);

export const suppressedFiguresFor = (projectId: string): RegExp[] =>
  SUPPRESSED_CLAIMS.filter((claim) => claim.projectId === projectId).map((claim) =>
    figurePattern(claim.figure)
  );

const LIST_FIELDS = ["myRole", "whatIBuilt", "uxDecisions", "nextImprovements"] as const;

const OPTIONAL_LIST_FIELDS = ["constraints", "testingStrategy", "lessons"] as const;

export const isQualifiedOutcome = (outcome: ProjectOutcome): outcome is QualifiedOutcome =>
  typeof outcome !== "string";

export const outcomeText = (outcome: ProjectOutcome): string =>
  isQualifiedOutcome(outcome) ? outcome.text : outcome;

/** A percentage, a multiplier or a count with a unit: anything a reader could take as a metric. */
const FIGURE = /\d\s?%|\b\d+(?:\.\d+)?x\b|\b\d+(?:\.\d+)?\s?(?:ms|s|kb|mb)\b/i;

export const statesFigure = (text: string): boolean => FIGURE.test(text);

/** GitHub advisory ids use this alphabet, in three groups of four. */
const ADVISORY_ID = /^GHSA(-[23456789cfghjmpqrvwx]{4}){3}$/;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const isHttps = (href: string) => href.startsWith("https://");

/**
 * The rules every published case study must meet. A figure in an outcome carries its evidence
 * label; the index line carries no figure; diagrams are valid; and a diagram of a job is marked
 * as conceptual, never presented as the employer's real system. An advisory names its published
 * GitHub record, its fix and how the fix was verified, and every release claim links its evidence.
 */
export const caseStudyModelErrors = (project: Project): string[] => {
  const errors: string[] = [];
  const cs = project.caseStudy;
  cs.outcome.forEach((outcome, index) => {
    if (!isQualifiedOutcome(outcome) && statesFigure(outcome)) {
      errors.push(`${project.id}: outcome[${index}] states a figure without an evidence label.`);
    }
  });
  if (statesFigure(project.indexOutcome)) {
    errors.push(`${project.id}: indexOutcome states a figure; keep figures on the case study.`);
  }
  for (const spec of cs.architecture?.diagrams ?? []) {
    errors.push(...validateArchitectureDiagram(spec).map((error) => `${project.id}: ${error}`));
    if (
      project.classification === "employment" &&
      !spec.note?.startsWith(ARCHITECTURE_NOTE_EMPLOYER)
    ) {
      errors.push(`${project.id}: ${spec.id} must carry the employer note.`);
    }
  }
  for (const advisory of cs.advisories ?? []) {
    const at = `${project.id}: advisory ${advisory.id}`;
    if (!ADVISORY_ID.test(advisory.id)) errors.push(`${at} is not a GitHub advisory id.`);
    if (!ISO_DATE.test(advisory.published)) errors.push(`${at} needs an ISO publication date.`);
    if (!isHttps(advisory.href) || !advisory.href.endsWith(`/security/advisories/${advisory.id}`)) {
      errors.push(`${at} must link its published advisory.`);
    }
    if (!advisory.fixedIn.trim() || !advisory.verification.trim()) {
      errors.push(`${at} must say where it was fixed and how the fix was verified.`);
    }
  }
  (cs.releaseEvidence ?? []).forEach((item, index) => {
    if (!isHttps(item.source.href)) {
      errors.push(`${project.id}: releaseEvidence[${index}] must link its evidence.`);
    }
  });
  if (cs.roadmap && (!isHttps(cs.roadmap.source.href) || cs.roadmap.released.length === 0)) {
    errors.push(`${project.id}: the roadmap needs released items and a linked source.`);
  }
  return errors;
};

const scrubDiagram = (diagram: CaseStudyDiagram, carries: (text: string) => boolean) => {
  const { spec } = diagram;
  if (spec.type === "flow") {
    return {
      ...diagram,
      spec: {
        ...spec,
        steps: spec.steps.map(({ detail, ...step }) =>
          detail && !carries(detail) ? { ...step, detail } : step
        ),
      },
    };
  }
  if (spec.type === "layers") {
    return {
      ...diagram,
      spec: {
        ...spec,
        layers: spec.layers.map(({ detail, ...layer }) =>
          detail && !carries(detail) ? { ...layer, detail } : layer
        ),
      },
    };
  }
  return {
    ...diagram,
    spec: {
      ...spec,
      columns: spec.columns.map((column) => ({
        ...column,
        items: column.items.filter((item) => !carries(item)),
      })),
    },
  };
};

const walkStrings = (value: unknown, path: string, visit: (text: string, at: string) => void) => {
  if (typeof value === "string") visit(value, path);
  else if (Array.isArray(value))
    value.forEach((item, index) => walkStrings(item, `${path}[${index}]`, visit));
  else if (value && typeof value === "object")
    Object.entries(value).forEach(([key, item]) => walkStrings(item, `${path}.${key}`, visit));
};

export const toPublicProject = (project: Project): Project => {
  const patterns = suppressedFiguresFor(project.id);
  if (patterns.length === 0) return project;
  const carries = (text: string) => patterns.some((pattern) => pattern.test(text));

  const caseStudy: ProjectCaseStudy = { ...project.caseStudy };
  for (const key of LIST_FIELDS) caseStudy[key] = caseStudy[key].filter((line) => !carries(line));
  for (const key of OPTIONAL_LIST_FIELDS) {
    const lines = caseStudy[key];
    if (lines) caseStudy[key] = lines.filter((line) => !carries(line));
  }
  caseStudy.outcome = caseStudy.outcome.filter((outcome) => !carries(outcomeText(outcome)));
  if (caseStudy.diagrams) {
    caseStudy.diagrams = caseStudy.diagrams.map((diagram) => scrubDiagram(diagram, carries));
  }

  const overrides = PUBLIC_PROJECT_OVERRIDES[project.id] ?? {};
  const publicProject: Project = {
    ...project,
    cardProblem:
      carries(project.cardProblem) && overrides.cardProblem
        ? overrides.cardProblem
        : project.cardProblem,
    caseStudyMetaDescription:
      carries(project.caseStudyMetaDescription) && overrides.caseStudyMetaDescription
        ? overrides.caseStudyMetaDescription
        : project.caseStudyMetaDescription,
    caseStudy,
  };

  walkStrings(publicProject, project.id, (text, at) => {
    if (carries(text)) {
      throw new Error(`Suppressed claim still published at ${at}; add an override.`);
    }
  });
  return publicProject;
};

const PUBLIC_PROJECTS: Project[] = PROJECTS.map(toPublicProject);

const MODEL_ERRORS = PUBLIC_PROJECTS.flatMap(caseStudyModelErrors);
if (MODEL_ERRORS.length > 0) throw new Error(MODEL_ERRORS.join("\n"));

export const getOrderedProjects = (): Project[] =>
  [...PUBLIC_PROJECTS].sort(
    (a, b) =>
      (projectOrder.get(a.id) ?? Number.MAX_SAFE_INTEGER) -
      (projectOrder.get(b.id) ?? Number.MAX_SAFE_INTEGER)
  );

export const getDedicatedCaseStudyProjects = (): Project[] =>
  getOrderedProjects().filter((project) => project.hasDedicatedCaseStudy);

export const getProjectBySlug = (slug: string): Project | undefined =>
  PUBLIC_PROJECTS.find((project) => project.slug === slug);

export const getNextDedicatedCaseStudyProject = (slug: string): Project | undefined => {
  const dedicated = getDedicatedCaseStudyProjects();
  const index = dedicated.findIndex((project) => project.slug === slug);
  if (index === -1) return undefined;
  return dedicated[index + 1];
};

export const getProjectsByClassification = (classification: ProjectClassification): Project[] =>
  getOrderedProjects().filter((project) => project.classification === classification);

export const getDedicatedCaseStudySlugs = (): string[] =>
  getDedicatedCaseStudyProjects().map((project) => project.slug);
