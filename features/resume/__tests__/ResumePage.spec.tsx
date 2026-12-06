import { render, screen, within } from "@testing-library/react";

import ResumePage, { metadata } from "../../../app/resume/page";
import { HomeStructuredData } from "components/HomeStructuredData/HomeStructuredData";
import styles from "features/resume/Resume.module.css";
import { RESUME_HEADINGS, RESUME_META_TITLE, RESUME_PDF_PATH } from "data/resume";
import { CANONICAL_URL, PERSON_SCHEMA_ID, WEBSITE_SCHEMA_ID } from "data/site";
import { buildResume } from "utils/resume";
import { formatFileSize, resumePdfSize } from "utils/resumeFile";

const jsonLd = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('script[type="application/ld+json"]')).map(
    (script) => JSON.parse(script.textContent ?? "{}") as Record<string, unknown>
  );

const resume = buildResume();

describe("/resume", () => {
  it("shows the two AWS delivery stories, mentoring and independent backend work", () => {
    render(<ResumePage />);
    expect(screen.getByText(/Built the first TypeScript API on Lambda/)).toBeVisible();
    expect(screen.getByText(/Deployed a React app on Amazon S3/)).toBeVisible();
    expect(screen.getByText(/Mentored one to two engineers/)).toBeVisible();
    expect(screen.getByRole("heading", { name: "MigMig" })).toBeVisible();
    expect(
      screen.getByText(/PostgreSQL isolates each user’s drafts/, { selector: "p" })
    ).toBeVisible();
  });

  it("should own the main landmark with the name as its only h1", () => {
    render(<ResumePage />);
    const main = screen.getByRole("main");
    expect(main).toHaveAttribute("id", "main-content");
    expect(main).toHaveAttribute("data-print-document");
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(resume.name);
  });

  it("should render every resume section as a labelled region", () => {
    render(<ResumePage />);
    for (const title of [
      RESUME_HEADINGS.summary,
      RESUME_HEADINGS.specialization,
      RESUME_HEADINGS.competencies,
      RESUME_HEADINGS.experience,
      RESUME_HEADINGS.achievements,
      RESUME_HEADINGS.independent,
      RESUME_HEADINGS.openSource,
      RESUME_HEADINGS.education,
      RESUME_HEADINGS.walkthroughs,
      RESUME_HEADINGS.contact,
    ]) {
      expect(screen.getByRole("region", { name: title })).toBeInTheDocument();
    }
  });

  it("should open with role, availability and the strongest case studies", () => {
    render(<ResumePage />);
    const glance = screen.getByRole("region", { name: "At a glance" });
    expect(within(glance).getByText(resume.availability)).toBeInTheDocument();
    for (const work of resume.strongestWork) {
      expect(within(glance).getByRole("link", { name: new RegExp(work.title) })).toHaveAttribute(
        "href",
        work.href
      );
    }
    expect(screen.getByText(resume.headline)).toBeInTheDocument();
  });

  it("should offer the PDF with its type and size", () => {
    render(<ResumePage />);
    const download = screen.getByRole("link", { name: /Download PDF/ });
    expect(download).toHaveAttribute("href", RESUME_PDF_PATH);
    expect(download).toHaveAttribute("download");
    expect(download).toHaveAttribute("type", "application/pdf");
    const bytes = resumePdfSize();
    expect(bytes).not.toBeNull();
    expect(download).toHaveTextContent(`(PDF, ${formatFileSize(bytes!)})`);
  });

  it("should give every link that prints an absolute public address", () => {
    const { container } = render(<ResumePage />);
    const printed = Array.from(container.querySelectorAll("main a[href]")).filter(
      (anchor) => !anchor.closest(`[data-print="hide"], .${styles.screenOnly}`)
    );
    expect(printed.length).toBeGreaterThan(0);
    for (const anchor of printed) {
      const href = anchor.getAttribute("href")!;
      expect(href).toMatch(/^https:\/\//);
      expect(href).not.toMatch(/localhost|127\.0\.0\.1/);
    }
    expect(
      container.querySelector(
        `a.${styles.printOnly}[href="${CANONICAL_URL}/portfolio/ledgerguard"]`
      )
    ).not.toBeNull();
  });

  it("should show the last-updated date from the data", () => {
    const { container } = render(<ResumePage />);
    expect(container.querySelector("[data-resume-updated] time")).toHaveAttribute(
      "dateTime",
      resume.updated
    );
  });

  it("should describe the page as a ProfilePage of the site's one Person", () => {
    const { container } = render(<ResumePage />);
    const blocks = jsonLd(container);
    const profile = blocks.find((block) => block["@type"] === "ProfilePage");
    expect(profile).toEqual(
      expect.objectContaining({
        "@context": "https://schema.org",
        "@id": `${CANONICAL_URL}/resume`,
        url: `${CANONICAL_URL}/resume`,
        name: RESUME_META_TITLE,
        dateModified: resume.updated,
        isPartOf: { "@id": WEBSITE_SCHEMA_ID },
      })
    );

    const home = jsonLd(render(<HomeStructuredData />).container);
    const { "@context": _context, ...homePerson } = home.find(
      (block) => block["@type"] === "Person"
    )!;
    void _context;
    expect(profile?.mainEntity).toEqual(homePerson);
    expect((profile?.mainEntity as Record<string, unknown>)["@id"]).toBe(PERSON_SCHEMA_ID);

    const breadcrumbs = blocks.find((block) => block["@type"] === "BreadcrumbList");
    expect(breadcrumbs?.itemListElement).toEqual([
      { "@type": "ListItem", position: 1, name: "Home", item: CANONICAL_URL },
      { "@type": "ListItem", position: 2, name: "Resume", item: `${CANONICAL_URL}/resume` },
    ]);
  });

  it("should have a canonical URL and point to the PDF as an alternate", () => {
    expect(metadata.alternates?.canonical).toBe(`${CANONICAL_URL}/resume`);
    expect(metadata.alternates?.types).toEqual({
      "application/pdf": `${CANONICAL_URL}${RESUME_PDF_PATH}`,
    });
    expect(metadata.title).toEqual({ absolute: RESUME_META_TITLE });
    expect(metadata.openGraph?.url).toBe(`${CANONICAL_URL}/resume`);
  });
});
