import { existsSync } from "node:fs";
import { join } from "node:path";

import { render, screen, within } from "@testing-library/react";

import { PLAYGROUND_LABS, PLAYGROUND_PATH } from "data/playground";
import { PlaygroundIndex } from "features/playground/PlaygroundIndex";

describe("PlaygroundIndex", () => {
  it("should be a main landmark with one h1 and the breadcrumb trail", () => {
    render(<PlaygroundIndex />);
    expect(screen.getByRole("main")).toHaveAttribute("id", "main-content");
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("navigation", { name: "Breadcrumb" })).toHaveTextContent(
      "Home/Playground"
    );
  });

  it("should link every lab with its summary and what it covers", () => {
    render(<PlaygroundIndex />);
    const labs = screen.getByRole("region", { name: "Labs" });
    for (const lab of PLAYGROUND_LABS) {
      expect(within(labs).getByRole("link", { name: lab.title })).toHaveAttribute("href", lab.href);
      expect(within(labs).getByText(lab.summary)).toBeInTheDocument();
    }
  });

  it("should have a route for every lab", () => {
    for (const { href } of PLAYGROUND_LABS) {
      expect(href.startsWith(`${PLAYGROUND_PATH}/`)).toBe(true);
      expect(existsSync(join(process.cwd(), "app", href, "page.tsx"))).toBe(true);
    }
  });
});
