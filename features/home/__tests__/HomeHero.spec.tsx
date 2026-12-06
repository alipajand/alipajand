import { act, fireEvent, render, screen, within } from "@testing-library/react";

import { HomeHero } from "features/home/HomeHero";
import {
  HOME_STRATA_CAPTION,
  HOME_STRATA_LAYERS,
  HOMEPAGE_HERO_FOCUS,
  HOMEPAGE_HERO_INTRO,
  HOMEPAGE_PROOF_ARIA_LABEL,
} from "data/homepage";
import { HERO_PROFILE_LINKS_ARIA_LABEL } from "data/links";
import { installMatchMedia, installObservers } from "utils/motion/testEnvironment";

jest.mock("next/link", () => {
  return function MockLink({
    href,
    children,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
    return (
      <a href={href} {...props}>
        {children}
      </a>
    );
  };
});

beforeEach(() => {
  installMatchMedia(false);
  installObservers();
  jest.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("HomeHero", () => {
  it("leads with the role as the only h1, read as one phrase despite the word masks", () => {
    render(<HomeHero />);

    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading).toHaveAccessibleName("Senior Software Engineer");
    expect(heading).not.toHaveTextContent(/Senior Product Engineer/);
    expect(screen.getByText(HOMEPAGE_HERO_FOCUS.join(", "))).toBeInTheDocument();
    expect(screen.getByText(HOMEPAGE_HERO_INTRO)).toBeInTheDocument();
  });

  it("keeps the full-stack and AI work in the introduction", () => {
    expect(HOMEPAGE_HERO_INTRO).toMatch(/Node\.js\/Fastify/);
    expect(HOMEPAGE_HERO_INTRO).toMatch(/PostgreSQL/);
    expect(HOMEPAGE_HERO_INTRO).toMatch(/background jobs/);
    expect(HOMEPAGE_HERO_INTRO).toMatch(/AI workflows/);
  });

  it("points the calls to action at the portfolio, the resume and the contact section", () => {
    render(<HomeHero />);

    expect(screen.getByRole("link", { name: "View engineering work" })).toHaveAttribute(
      "href",
      "/portfolio"
    );
    expect(screen.getByRole("link", { name: "Resume and PDF" })).toHaveAttribute("href", "/resume");
    expect(screen.getByRole("link", { name: "Contact me" })).toHaveAttribute("href", "/#contact");
  });

  it("shows GitHub, LinkedIn, and booking links in the first screen", () => {
    render(<HomeHero />);

    const profileLinks = screen.getByRole("list", { name: HERO_PROFILE_LINKS_ARIA_LABEL });
    expect(
      within(profileLinks)
        .getAllByRole("link")
        .map((link) => link.getAttribute("href"))
    ).toEqual([
      "https://github.com/alipajand",
      "https://linkedin.com/in/alipajand",
      "https://calendly.com/alipajand/intro",
    ]);
  });

  it("shows four proof points without a percentage", () => {
    render(<HomeHero />);

    const proof = screen.getByLabelText(HOMEPAGE_PROOF_ARIA_LABEL);
    expect(
      within(proof)
        .getAllByRole("term")
        .map((term) => term.textContent)
    ).toEqual([
      "9+ years",
      "Four product surfaces",
      "Open-source maintainer",
      "End-to-end ownership",
    ]);
    expect(proof).not.toHaveTextContent(/%/);
  });

  it("renders every strata layer and links to the case studies behind it as HTML", () => {
    render(<HomeHero />);

    const figure = screen.getByRole("figure", { name: HOME_STRATA_CAPTION });
    const layers = Array.from(figure.querySelectorAll<HTMLElement>("[data-layer]"));
    expect(layers).toHaveLength(HOME_STRATA_LAYERS.length);
    expect(layers[0]).toHaveAttribute("data-active");
    expect(layers[0]).toHaveTextContent(/Interface.*React · Next\.js · TypeScript.*LedgerGuard/);
    HOME_STRATA_LAYERS.forEach((layer, index) => {
      const links = within(layers[index]).getAllByRole("link");
      expect(links.map((link) => link.getAttribute("href"))).toEqual(
        layer.work.map((slug) => `/portfolio/${slug}`)
      );
    });
    expect(within(layers[5]).getByRole("link", { name: "ci-kit" })).toBeInTheDocument();
  });

  it("lights the layer whose case studies take keyboard focus, and lets go on the way out", () => {
    render(<HomeHero />);

    const figure = screen.getByRole("figure", { name: HOME_STRATA_CAPTION });
    const layers = Array.from(figure.querySelectorAll<HTMLElement>("[data-layer]"));
    const [apiLink] = within(layers[2]).getAllByRole("link");
    act(() => apiLink.focus());
    expect(layers[2]).toHaveAttribute("data-active");
    expect(figure.querySelectorAll("[data-active]")).toHaveLength(1);
    expect(figure.querySelector("[data-readout]")).toHaveTextContent("03 / 06 · API");

    const [toolingLink] = within(layers[5]).getAllByRole("link");
    act(() => toolingLink.focus());
    expect(layers[5]).toHaveAttribute("data-active");
    expect(layers[2]).not.toHaveAttribute("data-active");
  });

  it("pins a layer when its band is tapped", () => {
    render(<HomeHero />);

    const figure = screen.getByRole("figure", { name: HOME_STRATA_CAPTION });
    const layers = Array.from(figure.querySelectorAll<HTMLElement>("[data-layer]"));
    fireEvent.click(layers[3]);
    expect(layers[3]).toHaveAttribute("data-active");
    expect(figure.querySelectorAll("[data-active]")).toHaveLength(1);
  });
});
