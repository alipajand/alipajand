import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";

import { ArchitectureDiagram } from "components/hairline/ArchitectureDiagram/ArchitectureDiagram";
import { resetMotionPreferenceForTests } from "utils/motion/motionPreference";
import {
  installMatchMedia,
  installObservers,
  type MediaControl,
} from "utils/motion/testEnvironment";
import type { ArchitectureDiagramSpec } from "utils/architectureDiagram";
import { resetThemeForTests, THEME_STORAGE_KEY } from "utils/theme/theme";

const node = (id: string, col: number, row: number) => ({
  id,
  label: `${id[0].toUpperCase()}${id.slice(1)}`,
  kind: "service" as const,
  col,
  row,
  detail: `What ${id} does.`,
});

const SPEC: ArchitectureDiagramSpec = {
  id: "sample",
  title: "Sample system",
  caption: "Caption text.",
  evidence: "illustrative",
  note: "Not a real system.",
  nodes: [
    node("web", 0, 0),
    { ...node("api", 1, 0), children: [{ label: "Routes", detail: "validated" }] },
    node("worker", 1, 1),
  ],
  edges: [
    { from: "web", to: "api", kind: "request", label: "calls" },
    { from: "api", to: "worker", kind: "event", flow: true },
  ],
  groups: [{ id: "core", label: "Core", kind: "trust", nodes: ["api"] }],
  steps: [
    { label: "Call", detail: "The web app calls the API.", nodes: ["web", "api"] },
    { label: "Hand off", detail: "The API queues work.", nodes: ["api", "worker"] },
  ],
};

let media: MediaControl;

beforeEach(() => {
  window.localStorage.clear();
  resetMotionPreferenceForTests();
  media = installMatchMedia(false);
  installObservers();
  resetThemeForTests();
  window.localStorage.setItem(THEME_STORAGE_KEY, "dark");
});

const nodeButton = (name: RegExp) => screen.getByRole("button", { name });

describe("ArchitectureDiagram", () => {
  it("renders a static drawing and a full text version without JavaScript", () => {
    const html = renderToStaticMarkup(<ArchitectureDiagram spec={SPEC} />);
    expect(html).not.toMatch(/<button/);
    expect(html).toContain("<details");
    for (const text of ["What web does.", "Routes: validated", "calls", "The API queues work."]) {
      expect(html).toContain(text);
    }
    expect(html).toContain("Not a real system.");
  });

  it("opens the text version expanded when asked", () => {
    const html = renderToStaticMarkup(<ArchitectureDiagram spec={SPEC} textVersion="open" />);
    expect(html).not.toContain("<details");
    expect(html).toContain("What worker does.");
  });

  it("makes components a single tab stop with arrow-key movement", () => {
    render(<ArchitectureDiagram spec={SPEC} />);
    const web = nodeButton(/Web$/);
    const api = nodeButton(/Api$/);
    expect(web).toHaveAttribute("tabindex", "0");
    expect(api).toHaveAttribute("tabindex", "-1");

    act(() => web.focus());
    fireEvent.keyDown(web, { key: "ArrowRight" });
    expect(api).toHaveFocus();
    expect(api).toHaveAttribute("tabindex", "0");
    fireEvent.keyDown(api, { key: "ArrowDown" });
    expect(nodeButton(/Worker$/)).toHaveFocus();
    fireEvent.keyDown(nodeButton(/Worker$/), { key: "Home" });
    expect(web).toHaveFocus();
  });

  it("expands a component on Enter and closes it on Escape, returning focus", () => {
    render(<ArchitectureDiagram spec={SPEC} />);
    const api = nodeButton(/Api$/);
    act(() => api.focus());
    fireEvent.click(api);
    expect(api).toHaveAttribute("aria-expanded", "true");
    const panel = screen.getByRole("region", { name: "Api" });
    expect(within(panel).getByText("What api does.")).toBeInTheDocument();
    expect(within(panel).getByRole("button", { name: /Go to Worker \(outgoing\)/ })).toBeVisible();
    expect(screen.getByRole("status")).toHaveTextContent(/Api: details shown/);

    fireEvent.keyDown(api, { key: "Escape" });
    expect(api).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("region", { name: "Api" })).not.toBeInTheDocument();
    expect(api).toHaveFocus();
  });

  it("steps through the sequence and lights only that step", () => {
    render(<ArchitectureDiagram spec={SPEC} />);
    fireEvent.click(screen.getByRole("button", { name: "Step through" }));
    expect(screen.getByText("The web app calls the API.", { selector: "p" })).toBeVisible();
    expect(nodeButton(/Worker$/)).toHaveAttribute("data-lit", "off");
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(nodeButton(/Worker$/)).toHaveAttribute("data-lit", "on");
    fireEvent.click(screen.getByRole("button", { name: "Show all" }));
    expect(nodeButton(/Worker$/)).not.toHaveAttribute("data-lit");
  });

  it("only marks data as flowing when motion is allowed", () => {
    const wake = () => act(() => void document.dispatchEvent(new Event("visibilitychange")));
    const { container, unmount } = render(<ArchitectureDiagram spec={SPEC} />);
    wake();
    expect(container.querySelector("[data-hydrated]")).toHaveAttribute("data-flowing");
    unmount();

    media.setMatches(true);
    const reduced = render(<ArchitectureDiagram spec={SPEC} />);
    wake();
    expect(reduced.container.querySelector("[data-hydrated]")).not.toHaveAttribute("data-flowing");
  });
});
