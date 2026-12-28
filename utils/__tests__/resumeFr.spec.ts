import { EDUCATION, EXPERIENCE } from "data/experience";
import { LINKS } from "data/links";
import {
  RESUME_FR_EDUCATION,
  RESUME_FR_HEADLINE,
  RESUME_FR_INDEPENDENT,
  RESUME_FR_LOOKING_FOR,
  RESUME_FR_META_DESCRIPTION,
  RESUME_FR_NOTE,
  RESUME_FR_PAGE_LINKS,
  RESUME_FR_REVIEWED,
  RESUME_FR_ROLES,
  RESUME_FR_SUMMARY,
  RESUME_FR_UPSTREAM,
} from "data/resumeFr";
import { CANONICAL_URL } from "data/site";
import { buildResumeMetadata, buildResumeFrMetadata } from "utils/metadata";
import { CONTRIBUTION_SNAPSHOT } from "utils/contributions";
import { getDedicatedCaseStudySlugs } from "utils/projects";
import { buildResumeFr, formatFrenchDate, resumeLanguageAlternates } from "utils/resumeFr";

const prose = [
  ...RESUME_FR_SUMMARY,
  RESUME_FR_LOOKING_FOR,
  RESUME_FR_INDEPENDENT,
  ...RESUME_FR_UPSTREAM.map((entry) => entry.text),
  RESUME_FR_HEADLINE,
  RESUME_FR_NOTE,
  RESUME_FR_META_DESCRIPTION,
  ...RESUME_FR_ROLES.flatMap((role) => [role.role, role.text]),
  ...RESUME_FR_EDUCATION.flatMap((entry) => [entry.degree, entry.institution]),
];

describe("French resume", () => {
  const resume = buildResumeFr();

  it("should take each organisation and period from the English experience", () => {
    expect(resume.roles.map((role) => role.organization)).toEqual([
      "LedgerGuard",
      "AlwaysGeeky Games",
      "Emplifi",
      "ControlTech",
    ]);
    for (const role of resume.roles) {
      const source = EXPERIENCE.find((entry) => entry.id === role.id);
      expect(role.period.replace("aujourd’hui", "Present")).toBe(source?.period);
    }
  });

  it("should write a current role as running until today, in French", () => {
    expect(resume.roles[0].period).toBe("2026–aujourd’hui");
    expect(resume.roles.map((role) => role.period).join(" ")).not.toContain("Present");
  });

  it("should link only to case studies that exist", () => {
    const slugs = getDedicatedCaseStudySlugs();
    for (const role of resume.roles) {
      expect(role.caseStudyHref).toMatch(/^\/portfolio\//);
      expect(slugs).toContain(role.caseStudyHref?.replace("/portfolio/", ""));
    }
  });

  it("should take each degree's period from the English education", () => {
    expect(resume.education).toHaveLength(EDUCATION.length);
    for (const entry of resume.education) {
      expect(entry.period).toBe(EDUCATION.find((source) => source.id === entry.id)?.period);
    }
  });

  it("should give every profile link a French label and the English address", () => {
    expect(resume.profiles.map((profile) => profile.href)).toEqual(LINKS.map((link) => link.href));
    expect(resume.profiles.map((profile) => profile.label)).toEqual([
      "Prendre rendez-vous",
      "LinkedIn",
      "GitHub",
    ]);
  });

  it("should date itself in French, by the day in UTC", () => {
    expect(formatFrenchDate("2026-12-23")).toBe("23 décembre 2026");
    expect(formatFrenchDate("2027-01-11")).toBe("11 janvier 2027");
    expect(resume.updated).toBe(RESUME_FR_REVIEWED);
    expect(resume.updatedLabel).toBe(formatFrenchDate(RESUME_FR_REVIEWED));
  });

  it("should write the first of a month as an ordinal", () => {
    expect(formatFrenchDate("2027-01-01")).toBe("1er janvier 2027");
    expect(formatFrenchDate("2027-03-01")).toBe("1er mars 2027");
    expect(formatFrenchDate("2027-03-10")).toBe("10 mars 2027");
    expect(formatFrenchDate("2027-03-21")).toBe("21 mars 2027");
  });

  it("should use one spelling for each borrowed term", () => {
    for (const text of prose) {
      expect(text).not.toMatch(/frontend|backend|fullstack|full stack/i);
      expect(text).not.toMatch(/développeur logiciel\b/i);
    }
  });

  it("should list only merged upstream work, with releases from the snapshot", () => {
    const { upstream } = buildResumeFr();
    expect(upstream.map((entry) => entry.project)).toEqual(["Storybook", "Archify"]);
    for (const pull of upstream.flatMap((entry) => entry.pulls)) {
      const item = CONTRIBUTION_SNAPSHOT.contributions.find((entry) => entry.url === pull.href);
      expect(item?.status).toBe("merged");
      expect(pull.release).toBe(item?.release?.tag ?? null);
    }
  });

  it("should not call the role an engineer's, a title Quebec reserves", () => {
    for (const text of prose) expect(text).not.toMatch(/ing[ée]nieur/i);
  });

  it("should follow Quebec punctuation", () => {
    for (const text of prose) {
      expect(text).not.toMatch(/ [;!?]/);
      expect(text).not.toMatch(/[^\u00a0]:(?!\/\/)|« |[^\u00a0]»/);
      expect(text).not.toContain("'");
    }
  });

  it("should point only at pages of this site", () => {
    for (const link of RESUME_FR_PAGE_LINKS)
      expect(link.href).toMatch(/^\/(resume|portfolio|open-source|#contact)$/);
  });

  describe("hreflang", () => {
    const alternates = {
      en: `${CANONICAL_URL}/resume`,
      "fr-CA": `${CANONICAL_URL}/resume/fr`,
      "x-default": `${CANONICAL_URL}/resume`,
    };

    it("should name both versions, with English as the default", () => {
      expect(resumeLanguageAlternates()).toEqual(alternates);
    });

    it("should be declared by both pages, each with its own canonical address", () => {
      const english = buildResumeMetadata();
      const french = buildResumeFrMetadata();

      expect(english.alternates?.languages).toEqual(alternates);
      expect(french.alternates?.languages).toEqual(alternates);
      expect(english.alternates?.canonical).toBe(`${CANONICAL_URL}/resume`);
      expect(french.alternates?.canonical).toBe(`${CANONICAL_URL}/resume/fr`);
    });

    it("should describe the French page in French", () => {
      const french = buildResumeFrMetadata();

      expect(french.description).toBe(RESUME_FR_META_DESCRIPTION);
      expect(french.openGraph).toMatchObject({ locale: "fr_CA" });
    });
  });
});
