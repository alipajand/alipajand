import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";

import { PresentationContent } from "features/portfolio/presentation/PresentationContent";
import { installMatchMedia, installObservers } from "utils/motion/testEnvironment";
import { getProjectBySlug } from "utils/projects";

jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ href, children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

const project = getProjectBySlug("ledgerguard")!;
const steps = () => Array.from(document.querySelectorAll<HTMLElement>("[data-step]"));
const visibleTitles = () =>
  steps()
    .filter((step) => !step.hasAttribute("data-off"))
    .map((step) => step.querySelector("h2")!.textContent);

beforeEach(() => {
  window.history.replaceState(null, "", "/portfolio/ledgerguard/presentation");
  installMatchMedia(false);
  installObservers();
});

describe("PresentationContent", () => {
  it("renders every step on one page, with anchors and no controls, before JavaScript", () => {
    const html = renderToStaticMarkup(<PresentationContent project={project} />);
    for (const id of ["problem", "architecture", "decisions", "implementation", "outcome"]) {
      expect(html).toContain(`id="step-${id}"`);
      expect(html).toContain(`href="#step-${id}"`);
    }
    expect(html).not.toContain("data-off");
    expect(html).not.toContain("Next step");
    expect(html).not.toContain("<details");
  });

  it("shows one step at a time and moves with the arrow and page keys", () => {
    render(<PresentationContent project={project} />);
    expect(visibleTitles()).toEqual(["[ 01 ]Problem"]);

    fireEvent.keyDown(document.body, { key: "ArrowRight" });
    expect(visibleTitles()).toEqual(["[ 02 ]Architecture"]);
    expect(screen.getByRole("heading", { level: 2, name: /Architecture/ })).toHaveFocus();
    expect(window.location.hash).toBe("#step-architecture");

    fireEvent.keyDown(document.body, { key: "End" });
    expect(visibleTitles()).toEqual(["[ 05 ]Outcome"]);
    fireEvent.keyDown(document.body, { key: "PageUp" });
    expect(visibleTitles()).toEqual(["[ 04 ]Implementation"]);
    fireEvent.keyDown(document.body, { key: "Home" });
    expect(visibleTitles()).toEqual(["[ 01 ]Problem"]);
  });

  it("announces the step and marks it current in the step list", () => {
    render(<PresentationContent project={project} />);
    fireEvent.click(screen.getByRole("button", { name: "Next step" }));
    const status = screen
      .getAllByRole("status")
      .find((node) => node.textContent?.startsWith("Step"));
    expect(status).toHaveTextContent("Step 2 of 5: Architecture");
    const list = screen.getByRole("navigation", { name: "Steps" });
    expect(within(list).getByRole("link", { current: "step" })).toHaveTextContent("Architecture");
    expect(screen.getByRole("button", { name: "Previous step" })).not.toHaveAttribute(
      "aria-disabled"
    );
  });

  it("leaves keys alone inside a diagram and with modifiers held", () => {
    render(<PresentationContent project={project} />);
    fireEvent.keyDown(document.body, { key: "ArrowRight", metaKey: true });
    expect(visibleTitles()).toEqual(["[ 01 ]Problem"]);
    act(() => {
      fireEvent.click(screen.getByRole("link", { name: /Architecture/ }));
    });
    const node = document.querySelector<HTMLElement>("[data-architecture-diagram] button")!;
    fireEvent.keyDown(node, { key: "ArrowRight" });
    expect(visibleTitles()).toEqual(["[ 02 ]Architecture"]);
  });

  it("opens the step named in the address", () => {
    window.history.replaceState(null, "", "#step-decisions");
    render(<PresentationContent project={project} />);
    expect(visibleTitles()).toEqual(["[ 03 ]Decisions"]);
  });
});
