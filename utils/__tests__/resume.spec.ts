/** @jest-environment node */

import { readFileSync } from "node:fs";
import { join } from "node:path";

import { ABOUT_PARAGRAPHS } from "data/about";
import { CONTACT_AVAILABILITY } from "data/contact";
import { OPEN_SOURCE_LOGIN } from "data/contributionSources";
import { EDUCATION, EXPERIENCE } from "data/experience";
import { HIRING_FIT_CARDS } from "data/hiringFit";
import { MAINTAINED_TOOL_SUMMARIES, OPEN_SOURCE_UPSTREAM_PROJECTS } from "data/openSourcePage";
import { RESUME_REVIEWED, type ResumeRoleHighlights } from "data/resume";
import { SITE_META_DESCRIPTION, TAGLINE } from "data/site";
import { CONTRIBUTION_SNAPSHOT } from "utils/contributions";
import { getDedicatedCaseStudySlugs, getOrderedProjects, statesFigure } from "utils/projects";
import { buildResume, latestDate, printUrl, resumeModelErrors, resumeUpdated } from "utils/resume";

const resume = buildResume();
const projects = getOrderedProjects();
const caseStudySlugs = new Set(getDedicatedCaseStudySlugs());

const caseStudyText = (projectName: string): string[] => {
  const project = projects.find((entry) => entry.name === projectName);
  if (!project) return [];
  const cs = project.caseStudy;
  return [
    ...cs.myRole,
    ...cs.whatIBuilt,
    ...(cs.testingStrategy ?? []),
    ...cs.outcome.map((outcome) => (typeof outcome === "string" ? outcome : outcome.text)),
  ];
};

describe("resume model", () => {
  it("should resolve every reference it makes", () => {
    expect(resumeModelErrors()).toEqual([]);
  });

  it("should report a bullet that no longer matches its case study", () => {
    const highlights: ResumeRoleHighlights[] = [
      {
        experience: "emplifi",
        project: "emplifi",
        lines: [
          { field: "myRole", startsWith: "Built dashboard modules" },
          { field: "myRole", startsWith: "A line that was reworded" },
          { field: "myRole", startsWith: "Mentored one to two" },
        ],
      },
    ];
    expect(resumeModelErrors(projects, highlights)).toEqual([
      'highlights emplifi: 0 myRole lines start with "A line that was reworded", expected 1.',
    ]);
  });

  it("should refuse a bullet that states a figure, which belongs on the case study", () => {
    const project = projects.find((entry) => entry.id === "emplifi")!;
    const withFigure = {
      ...project,
      caseStudy: {
        ...project.caseStudy,
        myRole: [...project.caseStudy.myRole, "Cut chart paint cost by 80% on webviews."],
      },
    };
    const highlights: ResumeRoleHighlights[] = [
      {
        experience: "emplifi",
        project: "emplifi",
        lines: [
          { field: "myRole", startsWith: "Built dashboard modules" },
          { field: "myRole", startsWith: "Cut chart paint cost" },
          { field: "myRole", startsWith: "Mentored one to two" },
        ],
      },
    ];
    expect(
      resumeModelErrors(
        projects.map((entry) => (entry.id === "emplifi" ? withFigure : entry)),
        highlights
      )
    ).toEqual([
      'highlights emplifi: "Cut chart paint cost…" states a figure; keep it on the case study.',
    ]);
  });

  it("should report unknown roles, projects without case studies, and bullet counts", () => {
    const errors = resumeModelErrors(projects, [
      {
        experience: "nowhere",
        project: "missing",
        lines: [{ field: "myRole", startsWith: "Anything" }],
      },
    ]);
    expect(errors).toEqual([
      'highlights nowhere: no experience entry "nowhere".',
      "highlights nowhere: needs three to five bullets, has 1.",
      'highlights nowhere: no project "missing".',
    ]);
  });
});

describe("buildResume", () => {
  it("should list every role in data/experience.ts with its published title and dates", () => {
    expect(
      resume.roles.map(({ id, organization, role, period }) => ({ id, organization, role, period }))
    ).toEqual(
      EXPERIENCE.map(({ id, organization, role, period }) => ({ id, organization, role, period }))
    );
  });

  it("should match each role's dates to its case study's timeframe", () => {
    for (const role of resume.roles) {
      if (!role.caseStudy) continue;
      const project = projects.find((entry) => `/portfolio/${entry.slug}` === role.caseStudy?.href);
      expect(project?.timeframe).toBe(role.period);
    }
  });

  it("should give roles with a case study three to five bullets taken word for word from it", () => {
    for (const role of resume.roles) {
      if (!role.caseStudy) {
        expect(role.bullets).toEqual([]);
        expect(role.summary).toBe(EXPERIENCE.find((entry) => entry.id === role.id)?.summary);
        continue;
      }
      expect(role.bullets.length).toBeGreaterThanOrEqual(3);
      expect(role.bullets.length).toBeLessThanOrEqual(5);
      const source = caseStudyText(role.caseStudy.name);
      role.bullets.forEach((bullet) => expect(source).toContain(bullet));
    }
  });

  it("should carry no figure that would lose its evidence label", () => {
    const lines = [
      ...resume.roles.flatMap((role) => role.bullets),
      ...resume.achievements.map((achievement) => achievement.text),
      ...resume.independent.map((project) => project.outcome),
    ];
    expect(lines.filter(statesFigure)).toEqual([]);
  });

  it("should take its text from the modules that publish it", () => {
    expect(resume.headline).toBe(TAGLINE);
    expect(resume.availability).toBe(CONTACT_AVAILABILITY);
    expect(resume.summary[0]).toBe(SITE_META_DESCRIPTION);
    expect(ABOUT_PARAGRAPHS).toContain(resume.summary[1]);
    expect(resume.competencies.map((group) => group.items.join(", "))).toEqual(
      HIRING_FIT_CARDS.map((card) => card.body)
    );
    expect(resume.education).toBe(EDUCATION);
    resume.achievements.forEach((achievement) => {
      expect(projects.map((project) => project.indexOutcome)).toContain(achievement.text);
    });
  });

  it("should not copy text that lives in another module", () => {
    const framing = readFileSync(join(process.cwd(), "data", "resume.ts"), "utf8");
    const published = [
      SITE_META_DESCRIPTION,
      CONTACT_AVAILABILITY,
      ...ABOUT_PARAGRAPHS,
      ...EXPERIENCE.map((entry) => entry.summary),
      ...HIRING_FIT_CARDS.flatMap((card) => [card.body, card.depth]),
      ...projects.flatMap((project) => [
        project.indexOutcome,
        project.employerContext,
        ...caseStudyText(project.name),
      ]),
    ];
    expect(published.filter((text) => framing.includes(text))).toEqual([]);
  });

  it("should link only to case studies and presentation views that exist", () => {
    const links = [
      ...resume.strongestWork,
      ...resume.achievements.map((achievement) => achievement.caseStudy),
      ...resume.independent.flatMap((project) => (project.caseStudy ? [project.caseStudy] : [])),
      ...resume.roles.flatMap((role) => (role.caseStudy ? [role.caseStudy] : [])),
    ];
    links.forEach((link) => {
      expect(link.href).toMatch(/^\/portfolio\/[a-z0-9-]+$/);
      expect(caseStudySlugs.has(link.href.split("/")[2])).toBe(true);
    });
    const walkthroughs = resume.walkthroughs.flatMap((theme) => theme.items);
    expect(walkthroughs.length).toBeGreaterThan(0);
    walkthroughs.forEach((link) => {
      const [, , slug, view] = link.href.split("/");
      expect(view).toBe("presentation");
      expect(caseStudySlugs.has(slug)).toBe(true);
    });
  });

  it("should group the walkthroughs by the topics an interview covers", () => {
    expect(resume.walkthroughs.map((theme) => theme.id)).toEqual([
      "frontend-architecture",
      "design-systems",
      "performance",
      "full-stack-ownership",
      "open-source",
      "security-testing",
    ]);
  });

  it("should list independent products that are not already roles", () => {
    const roleIds = new Set(EXPERIENCE.map((entry) => entry.id));
    expect(resume.independent.length).toBeGreaterThan(0);
    resume.independent.forEach((project) => expect(roleIds.has(project.id)).toBe(false));
  });

  it("links the profile README to maintained and featured projects and the full timeline", () => {
    const readme = readFileSync(join(process.cwd(), "README.md"), "utf8");
    for (const repo of CONTRIBUTION_SNAPSHOT.repositories) {
      if (repo.role === "maintained") expect(readme).toContain(`href="${repo.url}"`);
    }
    // The weekly refresh can discover new repositories without editing the profile.
    for (const project of OPEN_SOURCE_UPSTREAM_PROJECTS) {
      expect(readme).toContain(
        `href="https://github.com/${project.repository}/pulls?q=is%3Apr+author%3A${OPEN_SOURCE_LOGIN}"`
      );
    }
    expect(readme).toContain("(https://alipajand.com/open-source#contributions)");
  });

  it("should report open-source status from the snapshot alone", () => {
    const maintained = CONTRIBUTION_SNAPSHOT.repositories.filter(
      (repository) => repository.role === "maintained"
    );
    expect(resume.maintained.map((project) => project.repository.href)).toEqual(
      maintained.map((repository) => repository.url)
    );
    for (const project of resume.maintained) {
      const repository = maintained.find((entry) => entry.url === project.repository.href);
      expect(project.release?.tag).toBe(repository?.latestRelease?.tag);
      expect(Object.values(MAINTAINED_TOOL_SUMMARIES)).toContain(project.summary);
    }
    expect(resume.upstream.map((project) => project.title)).toEqual(
      OPEN_SOURCE_UPSTREAM_PROJECTS.filter((project) => !project.offResume).map(
        (project) => project.title
      )
    );
    // One more line pushes the Letter print onto a third page (e2e/resume.e2e.ts).
    expect(resume.upstream.map((project) => project.title)).not.toContain("Supabase");
    for (const project of resume.upstream) {
      const repository = OPEN_SOURCE_UPSTREAM_PROJECTS.find(
        (entry) => entry.title === project.title
      )!.repository;
      const pulls = CONTRIBUTION_SNAPSHOT.contributions.filter(
        (item) => item.repository === repository && item.kind === "pr"
      );
      expect(project.merged).toBe(pulls.filter((pull) => pull.status === "merged").length);
      expect(project.open).toBe(pulls.filter((pull) => pull.status === "open").length);
    }
    expect(resume.openSourceAsOf).toBe(CONTRIBUTION_SNAPSHOT.fetchedAt.slice(0, 10));
  });
});

describe("resume date", () => {
  it("should be the later of the review date and the snapshot date", () => {
    expect(resumeUpdated({ fetchedAt: "2020-01-01T10:00:00.000Z" })).toBe(RESUME_REVIEWED);
    expect(resumeUpdated({ fetchedAt: "2999-03-04T10:00:00.000Z" })).toBe("2999-03-04");
    expect(resume.updated).toBe(resumeUpdated(CONTRIBUTION_SNAPSHOT));
  });

  it("should compare calendar dates", () => {
    expect(latestDate("2026-12-05", "2026-12-05T23:59:00Z", "2026-11-30")).toBe("2026-12-05");
  });
});

describe("printUrl", () => {
  it("should print site paths on the canonical host and drop the scheme elsewhere", () => {
    expect(printUrl("/portfolio/emplifi")).toBe("alipajand.com/portfolio/emplifi");
    expect(printUrl("https://ledgerguard.io/")).toBe("ledgerguard.io");
  });
});
