import { render, screen, within } from "@testing-library/react";

import { ResumeFrPageContent } from "features/resume/ResumeFrPageContent";
import { ResumeIntro } from "features/resume/ResumeIntro";
import { RESUME_FR_REVIEWED } from "data/resumeFr";
import { buildResume } from "utils/resume";
import { buildResumeFr, formatFrenchDate } from "utils/resumeFr";

describe("French resume page", () => {
  const renderPage = () => render(<ResumeFrPageContent resume={buildResumeFr()} />);

  it("should mark its content as Canadian French", () => {
    renderPage();

    expect(screen.getByRole("main")).toHaveAttribute("lang", "fr-CA");
  });

  it("should have one heading for the name and a labelled region per section", () => {
    renderPage();

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Ali Pajand");
    for (const name of [
      "En bref",
      "Ce que je recherche",
      "Expérience récente",
      "Projets indépendants et logiciels libres",
      "Formation",
      "Liens",
    ]) {
      expect(screen.getByRole("region", { name })).toBeInTheDocument();
    }
  });

  it("should list the four recent roles with their periods", () => {
    renderPage();

    const experience = screen.getByRole("region", { name: "Expérience récente" });
    expect(
      within(experience)
        .getAllByRole("heading", { level: 3 })
        .map((heading) => heading.textContent)
    ).toEqual(["LedgerGuard", "AlwaysGeeky Games", "Emplifi", "ControlTech"]);
    expect(
      within(experience).getByText(
        "Développeur de logiciels senior · Produit indépendant · 2026–aujourd’hui"
      )
    ).toBeVisible();
    expect(within(experience).getByText("Développeur front-end · 2018–2022")).toBeVisible();
  });

  it("should name independent products and open-source work, and link to their status", () => {
    renderPage();

    const projects = screen.getByRole("region", {
      name: "Projets indépendants et logiciels libres",
    });
    expect(projects).toHaveTextContent("LedgerGuard et TallyFolio");
    for (const [number, path] of [
      [38048, "storybookjs/storybook"],
      [1825, "tt-a1i/archify"],
      [2165, "tt-a1i/archify"],
    ] as const) {
      expect(
        within(projects).getByRole("link", { name: `Demande de tirage nº\u00a0${number}` })
      ).toHaveAttribute("href", `https://github.com/${path}/pull/${number}`);
    }
    expect(projects).toHaveTextContent("intégrée à la version 11.1.2");
    expect(
      screen.getByRole("link", { name: "Projets libres et demandes de tirage (en anglais)" })
    ).toHaveAttribute("href", "/open-source");
  });

  it("should date the translation with a machine-readable day", () => {
    const { container } = renderPage();

    const time = container.querySelector("time");
    expect(time).toHaveAttribute("datetime", RESUME_FR_REVIEWED);
    expect(time).toHaveTextContent(formatFrenchDate(RESUME_FR_REVIEWED));
  });

  it("should say which links lead to English pages", () => {
    renderPage();

    expect(screen.getByRole("link", { name: "CV complet en anglais" })).toHaveAttribute(
      "href",
      "/resume"
    );
    const links = screen.getByRole("region", { name: "Liens" });
    for (const link of within(links).getAllByRole("link")) {
      expect(link).toHaveAccessibleName(/\(en anglais\)$/);
      expect(link).toHaveAttribute("hreflang", "en");
    }
    expect(
      screen.getByRole("link", { name: "Étude de cas (en anglais)\u00a0: Emplifi" })
    ).toHaveAttribute("href", "/portfolio/emplifi");
  });

  it("should be linked from the English resume, in French", () => {
    render(<ResumeIntro resume={buildResume()} pdfSize={null} />);

    const link = screen.getByRole("link", { name: "Version française" });
    expect(link).toHaveAttribute("href", "/resume/fr");
    expect(link).toHaveAttribute("lang", "fr-CA");
    expect(link).toHaveAttribute("hreflang", "fr-CA");
    expect(link.closest("[data-print='hide']")).not.toBeNull();
  });
});
