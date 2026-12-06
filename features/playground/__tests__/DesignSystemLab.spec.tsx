import { render, screen, within } from "@testing-library/react";

import { COMPONENT_DOCS } from "data/designSystem/components";
import { REFERENCE_SECTION, WORKBENCH_SECTION } from "data/designSystem/lab";
import { DesignSystemLab } from "features/playground/design-system/DesignSystemLab";
import { installObservers } from "utils/motion/testEnvironment";

beforeEach(() => installObservers());

describe("DesignSystemLab", () => {
  it("should render one h1, the breadcrumb trail and a section navigation", () => {
    render(<DesignSystemLab />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("navigation", { name: "Breadcrumb" })).toHaveTextContent(
      "Home/Playground/Design system"
    );
    const nav = screen.getByRole("navigation", { name: "Sections in this lab" });
    for (const id of [WORKBENCH_SECTION.id, REFERENCE_SECTION.id]) {
      expect(within(nav).getByRole("link", { name: new RegExp(`^${id}$`, "i") })).toHaveAttribute(
        "href",
        `#${id}`
      );
      expect(document.getElementById(id)).not.toBeNull();
    }
  });

  it("should render the workbench's starting state without script", () => {
    const { container } = render(<DesignSystemLab />);
    expect(container.querySelector("[data-island]")).toHaveAttribute("data-island", "static");
    const preview = screen.getByRole("group", { name: "Preview: Button" });
    expect(within(preview).getByRole("button", { name: "Save changes" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Generated usage code" })).toHaveTextContent(
      "<Button>Save changes</Button>"
    );
  });

  it("should document every component with props, notes, usage and a workbench link", () => {
    render(<DesignSystemLab />);
    for (const doc of COMPONENT_DOCS) {
      const entry = screen.getByRole("article", { name: doc.name });
      expect(within(entry).getByRole("table", { name: `${doc.name} props` })).toBeInTheDocument();
      expect(
        within(entry).getByRole("link", { name: `Open ${doc.name} in the workbench` })
      ).toHaveAttribute("href", `?component=${doc.id}#workbench`);
      expect(within(entry).getByText(doc.accessibility[0])).toBeInTheDocument();
    }
  });
});
