/** @jest-environment node */

import { OPEN_SOURCE_PROJECTS } from "data/openSourcePage";
import { PLAYGROUND_LABS } from "data/playground";
import { CANONICAL_URL, SITE_NAME } from "data/site";
import { buildLlmsFullTxt, buildLlmsTxt, LLMS_FULL_TXT_PATH } from "utils/llms";
import type { PostMeta } from "utils/posts";
import { getDedicatedCaseStudyProjects } from "utils/projects";

const posts: PostMeta[] = [
  {
    slug: "sample-post",
    title: "Sample post",
    date: "2026-01-02",
    excerpt: "Sample excerpt",
    tags: ["frontend"],
  },
];

describe("buildLlmsTxt", () => {
  const text = buildLlmsTxt({ projects: getDedicatedCaseStudyProjects(), posts });

  it("should start with the site name and a blockquote summary", () => {
    const [heading, , summary] = text.split("\n");
    expect(heading).toBe(`# ${SITE_NAME}`);
    expect(summary.startsWith("> ")).toBe(true);
  });

  it("should link every case study, open-source project, and post", () => {
    getDedicatedCaseStudyProjects().forEach((project) => {
      expect(text).toContain(`(${CANONICAL_URL}/portfolio/${project.slug})`);
    });
    OPEN_SOURCE_PROJECTS.forEach((project) => {
      expect(text).toContain(`[${project.title}](${project.repositoryUrl})`);
    });
    expect(text).toContain(`[Sample post](${CANONICAL_URL}/writing/sample-post): Sample excerpt`);
  });

  it("should list the resume page and its PDF", () => {
    expect(text).toContain(`[Resume](${CANONICAL_URL}/resume)`);
    expect(text).toContain(`${CANONICAL_URL}/ali-pajand-resume.pdf`);
  });

  it("should list the engineering quality page", () => {
    expect(text).toContain(`[Engineering quality](${CANONICAL_URL}/engineering/quality)`);
  });

  it("should list the playground and every lab in it", () => {
    expect(text).toContain(`[Playground](${CANONICAL_URL}/playground)`);
    for (const lab of PLAYGROUND_LABS) {
      expect(text).toContain(`[${lab.title}](${CANONICAL_URL}${lab.href})`);
    }
  });

  it("should offer LinkedIn, GitHub, booking and the contact form, and no email address", () => {
    const contact = text.slice(text.indexOf("## Contact"), text.indexOf("## Optional"));
    expect(contact).toContain("https://linkedin.com/in/alipajand");
    expect(contact).toContain("https://github.com/alipajand");
    expect(contact).toContain("https://calendly.com/alipajand/intro");
    expect(contact).toContain(`${CANONICAL_URL}/#contact`);
    expect(text).not.toMatch(/mailto:|@gmail\.com/);
  });

  it("should point to the full-text export", () => {
    expect(text).toContain(`${CANONICAL_URL}${LLMS_FULL_TXT_PATH}`);
  });
});

describe("buildLlmsFullTxt", () => {
  it("should inline post bodies and fall back to the excerpt", () => {
    const withBody = buildLlmsFullTxt({
      projects: getDedicatedCaseStudyProjects(),
      posts,
      getPostMarkdown: () => "Full markdown body",
    });
    const withoutBody = buildLlmsFullTxt({
      projects: getDedicatedCaseStudyProjects(),
      posts,
      getPostMarkdown: () => null,
    });

    expect(withBody).toContain("Full markdown body");
    expect(withBody).toContain("Tags: frontend");
    expect(withoutBody).toContain("Sample excerpt");
  });

  it("should list every role and degree", () => {
    const text = buildLlmsFullTxt({
      projects: getDedicatedCaseStudyProjects(),
      posts: [],
      getPostMarkdown: () => null,
    });

    expect(text).toContain(
      "### Independent freelance projects\n\nFreelance web developer · Alongside Rayvarz and ControlTech · 2015–2022\n\nBuilt web applications with Nuxt.js and Vue.js."
    );
    expect(text).toContain("### Rayvarz Software Engineering Company");
    expect(text).toContain(
      "- Master’s Degree, Computer Information Technology · 2014–2017 · Allameh Tabataba'i University"
    );
    expect(text).toContain(
      "- Bachelor’s Degree, Engineering/Industrial Management · 2010–2014 · Allameh Tabataba'i University"
    );
  });

  it("should include each case study's decisions", () => {
    const text = buildLlmsFullTxt({
      projects: getDedicatedCaseStudyProjects(),
      posts: [],
      getPostMarkdown: () => null,
    });

    getDedicatedCaseStudyProjects().forEach((project) => {
      expect(text).toContain(`### ${project.caseStudyTitle}`);
      project.caseStudy.technicalDecisions.forEach((decision) => {
        expect(text).toContain(decision.decision);
      });
    });
  });
});
