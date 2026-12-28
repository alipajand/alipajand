import { EDUCATION, EXPERIENCE } from "data/experience";
import { LINKS } from "data/links";
import { OPEN_SOURCE_UPSTREAM_PROJECTS } from "data/openSourcePage";
import { RESUME_PATH } from "data/resume";
import {
  RESUME_FR_EDUCATION,
  RESUME_FR_LANG,
  RESUME_FR_PATH,
  RESUME_FR_PRESENT,
  RESUME_FR_PROFILE_LABELS,
  RESUME_FR_REVIEWED,
  RESUME_FR_ROLES,
  RESUME_FR_UPSTREAM,
} from "data/resumeFr";
import { CANONICAL_URL } from "data/site";
import { buildContributionViews, CONTRIBUTION_SNAPSHOT, featuredPulls } from "utils/contributions";
import { getDedicatedCaseStudySlugs } from "utils/projects";

export interface ResumeFrRoleView {
  id: string;
  organization: string;
  role: string;
  period: string;
  text: string;
  caseStudyHref: string | null;
}

export interface ResumeFrDegreeView {
  id: string;
  degree: string;
  institution: string;
  period: string;
}

export interface ResumeFrProfileLink {
  label: string;
  href: string;
  value: string;
}

export interface ResumeFrUpstreamView {
  project: string;
  text: string;
  pulls: { number: number; href: string; release: string | null }[];
}

export interface ResumeFr {
  updated: string;
  updatedLabel: string;
  roles: ResumeFrRoleView[];
  upstream: ResumeFrUpstreamView[];
  education: ResumeFrDegreeView[];
  profiles: ResumeFrProfileLink[];
}

const found = <T>(value: T | undefined, what: string): T => {
  if (value === undefined) throw new Error(`French resume: ${what} does not exist.`);
  return value;
};

const frenchPeriod = (period: string): string =>
  period.replace(RESUME_FR_PRESENT.en, RESUME_FR_PRESENT.fr);

/**
 * "23 décembre 2026": the day in UTC, as the English resume dates itself. French writes the
 * first of the month as an ordinal, "1er janvier 2027", which Intl does not.
 */
export const formatFrenchDate = (date: string): string =>
  new Intl.DateTimeFormat(RESUME_FR_LANG, { dateStyle: "long", timeZone: "UTC" })
    .format(new Date(`${date}T00:00:00Z`))
    .replace(/^1 /, "1er ");

/** Addresses of the two language versions, for `hreflang`. English is the default. */
export const resumeLanguageAlternates = (): Record<string, string> => ({
  en: `${CANONICAL_URL}${RESUME_PATH}`,
  [RESUME_FR_LANG]: `${CANONICAL_URL}${RESUME_FR_PATH}`,
  "x-default": `${CANONICAL_URL}${RESUME_PATH}`,
});

export const buildResumeFr = (): ResumeFr => {
  const caseStudies = new Set(getDedicatedCaseStudySlugs());
  const views = buildContributionViews(CONTRIBUTION_SNAPSHOT);

  return {
    updated: RESUME_FR_REVIEWED,
    updatedLabel: formatFrenchDate(RESUME_FR_REVIEWED),
    roles: RESUME_FR_ROLES.map((entry) => {
      const source = found(
        EXPERIENCE.find((experience) => experience.id === entry.experience),
        `experience "${entry.experience}"`
      );
      if (entry.project && !caseStudies.has(entry.project)) {
        throw new Error(`French resume: case study "${entry.project}" does not exist.`);
      }
      return {
        id: source.id,
        organization: source.organization,
        role: entry.role,
        period: frenchPeriod(source.period),
        text: entry.text,
        caseStudyHref: entry.project ? `/portfolio/${entry.project}` : null,
      };
    }),
    upstream: RESUME_FR_UPSTREAM.map((entry) => {
      const project = found(
        OPEN_SOURCE_UPSTREAM_PROJECTS.find((item) => item.repository === entry.repository),
        `upstream project "${entry.repository}"`
      );
      return {
        project: project.title,
        text: entry.text,
        pulls: featuredPulls(project, views).map(({ pull }) => ({
          number: pull.number,
          href: pull.url,
          release: pull.release?.tag ?? null,
        })),
      };
    }),
    education: RESUME_FR_EDUCATION.map((entry) => {
      const source = found(
        EDUCATION.find((education) => education.id === entry.education),
        `education "${entry.education}"`
      );
      return {
        id: source.id,
        degree: entry.degree,
        institution: entry.institution,
        period: source.period,
      };
    }),
    profiles: LINKS.map((link) => ({
      label: found(RESUME_FR_PROFILE_LABELS[link.label], `a label for "${link.label}"`),
      href: link.href,
      value: link.value,
    })),
  };
};
