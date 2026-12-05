/** @jest-environment node */

import { CURATED_CONTRIBUTIONS } from "data/contributions";
import { ARCHITECTURE_NOTE_EMPLOYER } from "data/diagrams";
import { PROJECTS, type Project } from "data/projects";
import { projectConsiderationsTitle } from "data/projectsUi";
import { buildCaseSections } from "utils/caseStudySections";
import { resolveRelatedLinks } from "utils/caseStudyRelated";
import { buildContributionViews, CONTRIBUTION_SNAPSHOT } from "utils/contributions";
import { getAllPosts, type PostSummary } from "utils/posts";
import {
  caseStudyModelErrors,
  getOrderedProjects,
  getProjectBySlug,
  getProjectsByClassification,
  isQualifiedOutcome,
  outcomeText,
  statesFigure,
} from "utils/projects";

jest.mock("marked", () => ({
  marked: { parse: (content: string) => `<p>${content}</p>`, use: jest.fn() },
}));

const project = (slug: string) => getProjectBySlug(slug)!;

describe("case study model", () => {
  it("classifies every project", () => {
    expect(Object.fromEntries(getOrderedProjects().map((p) => [p.id, p.classification]))).toEqual({
      ledgerguard: "independent-product",
      alwaysgeeky: "employment",
      emplifi: "employment",
      "ci-kit": "open-source",
      "agent-tooling": "open-source",
      tallyfolio: "independent-product",
      controltech: "employment",
      mapbylaw: "independent-product",
    });
    expect(getProjectsByClassification("open-source").map((p) => p.id)).toEqual([
      "ci-kit",
      "agent-tooling",
    ]);
  });

  it("passes the publication rules for every published project", () => {
    for (const published of getOrderedProjects()) {
      expect(caseStudyModelErrors(published)).toEqual([]);
    }
  });

  it("rejects a figure without an evidence label", () => {
    const base = project("tallyfolio");
    const broken: Project = {
      ...base,
      indexOutcome: "Cut load time by 40%.",
      caseStudy: { ...base.caseStudy, outcome: ["Rendered 3x faster."] },
    };
    expect(caseStudyModelErrors(broken)).toEqual([
      "tallyfolio: outcome[0] states a figure without an evidence label.",
      "tallyfolio: indexOutcome states a figure; keep figures on the case study.",
    ]);
  });

  it("requires diagrams of employment work to say they are conceptual", () => {
    const base = project("emplifi");
    const [first] = base.caseStudy.architecture!.diagrams;
    const broken: Project = {
      ...base,
      caseStudy: {
        ...base.caseStudy,
        architecture: { summary: "", diagrams: [{ ...first, note: undefined }] },
      },
    };
    expect(caseStudyModelErrors(broken)).toEqual([
      `emplifi: ${first.id} must carry the employer note.`,
    ]);
    for (const p of getProjectsByClassification("employment")) {
      for (const spec of p.caseStudy.architecture?.diagrams ?? []) {
        expect(spec.note?.startsWith(ARCHITECTURE_NOTE_EMPLOYER)).toBe(true);
        expect(spec.evidence).toBe("illustrative");
      }
    }
  });

  it("states the Emplifi figure only as a reported outcome", () => {
    const emplifi = project("emplifi");
    const withFigure = emplifi.caseStudy.outcome.filter((o) => /80%/.test(outcomeText(o)));
    expect(withFigure).toHaveLength(1);
    const [figure] = withFigure;
    expect(isQualifiedOutcome(figure) && figure.evidence.kind).toBe("reported");
    const { caseStudy, ...card } = emplifi;
    expect(JSON.stringify(card)).not.toMatch(/80%/);
    expect(JSON.stringify(caseStudy.architecture)).not.toMatch(/80%/);
  });

  it("requires each advisory to name its published record, fix and verification", () => {
    const base = project("ci-kit");
    const [first] = base.caseStudy.advisories!;
    const broken: Project = {
      ...base,
      caseStudy: {
        ...base.caseStudy,
        advisories: [
          {
            ...first,
            id: "GHSA-0000-0000-0000",
            published: "November 28, 2026",
            href: "https://example.com/advisory",
            verification: " ",
          },
        ],
        releaseEvidence: [{ label: "Tag", detail: "Signed.", source: { label: "x", href: "/x" } }],
        roadmap: { ...base.caseStudy.roadmap!, released: [] },
      },
    };
    expect(caseStudyModelErrors(broken)).toEqual([
      "ci-kit: advisory GHSA-0000-0000-0000 is not a GitHub advisory id.",
      "ci-kit: advisory GHSA-0000-0000-0000 needs an ISO publication date.",
      "ci-kit: advisory GHSA-0000-0000-0000 must link its published advisory.",
      "ci-kit: advisory GHSA-0000-0000-0000 must say where it was fixed and how the fix was verified.",
      "ci-kit: releaseEvidence[0] must link its evidence.",
      "ci-kit: the roadmap needs released items and a linked source.",
    ]);
  });

  it("separates ci-kit's release from its roadmap and links every release claim", () => {
    const { caseStudy } = project("ci-kit");
    expect(caseStudy.roadmap?.release).toBe("1.7.0");
    expect(caseStudy.roadmap?.planned.length).toBeGreaterThan(0);
    expect(caseStudy.advisories?.map((advisory) => advisory.id)).toEqual([
      "GHSA-22rh-jppg-7h4h",
      "GHSA-6w26-j475-gv7x",
      "GHSA-65r6-pc6f-g83v",
    ]);
    for (const item of caseStudy.releaseEvidence ?? []) {
      expect(item.source.href).toMatch(
        /^https:\/\/github\.com\/alipajand\/ci-kit\/(releases\/tag|blob)\/v1\.7\.0/
      );
    }
    expect(JSON.stringify(caseStudy)).not.toMatch(/npmjs\.com\/package|marketplace\/actions/);
  });

  it("finds figures written as percentages, multipliers and durations", () => {
    expect(statesFigure("about 80% less")).toBe(true);
    expect(statesFigure("2x faster")).toBe(true);
    expect(statesFigure("under 200 ms")).toBe(true);
    expect(statesFigure("v1.2.0 released in 2026")).toBe(false);
    expect(statesFigure("13 categories")).toBe(false);
  });

  it("links only to posts and contributions that exist", () => {
    const slugs = new Set(getAllPosts().map((post) => post.slug));
    const curated = new Set(CURATED_CONTRIBUTIONS.map((c) => `${c.repository}#${c.number}`));
    const snapshot = new Set(
      CONTRIBUTION_SNAPSHOT.contributions.map((c) => `${c.repository}#${c.number}`)
    );
    for (const p of PROJECTS) {
      for (const slug of p.caseStudy.relatedWriting ?? []) expect(slugs).toContain(slug);
      for (const { repository, number } of p.caseStudy.relatedContributions ?? []) {
        expect(curated).toContain(`${repository}#${number}`);
        expect(snapshot).toContain(`${repository}#${number}`);
      }
    }
  });
});

describe("resolveRelatedLinks", () => {
  const post = (slug: string, title: string) => ({ slug, title }) as PostSummary;

  it("lists writing, then contributions, then the project's own links", () => {
    const tooling = project("agent-tooling");
    const links = resolveRelatedLinks(
      tooling,
      [post("agent-readiness-doctor", "Doctor"), post("agent-instructions-are-code", "Code")],
      buildContributionViews(CONTRIBUTION_SNAPSHOT)
    );
    expect(links.slice(0, 3)).toEqual([
      { label: "Code", href: "/writing/agent-instructions-are-code" },
      { label: "Doctor", href: "/writing/agent-readiness-doctor" },
      expect.objectContaining({ href: "/open-source#c-library-99" }),
    ]);
    expect(links.slice(3)).toEqual([...tooling.relatedLinks, ...tooling.liveLinks]);
  });

  it("leaves out posts that are not published and contributions not in the snapshot", () => {
    const tooling = project("agent-tooling");
    expect(resolveRelatedLinks(tooling, [], [])).toEqual([
      ...tooling.relatedLinks,
      ...tooling.liveLinks,
    ]);
  });
});

describe("case study sections", () => {
  it("names the considerations section after the areas it covers", () => {
    expect(projectConsiderationsTitle(["accessibility"])).toBe("Accessibility");
    expect(projectConsiderationsTitle(["privacy", "security"])).toBe("Security and privacy");
    expect(projectConsiderationsTitle(["accessibility", "privacy", "security"])).toBe(
      "Security, privacy and accessibility"
    );
  });

  it("adds architecture, testing and technical evidence where a project has them", () => {
    const ids = (slug: string) => buildCaseSections(project(slug)).map((s) => s.id);
    expect(ids("tallyfolio")).toEqual(
      expect.arrayContaining(["constraints", "architecture", "considerations", "testing"])
    );
    expect(ids("agent-tooling")).toContain("technical-evidence");
    expect(ids("controltech")).not.toContain("architecture");
  });
});
