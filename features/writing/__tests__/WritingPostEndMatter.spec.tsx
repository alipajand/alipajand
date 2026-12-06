import { render, screen, within } from "@testing-library/react";

import { WritingPostHeader } from "features/writing/WritingPostHeader";
import { WritingPostRelated } from "features/writing/WritingPostRelated";
import { WritingPostSources } from "features/writing/WritingPostSources";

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

const EMPTY = { caseStudies: [], contributions: [], experiments: [], posts: [] };

describe("WritingPostHeader", () => {
  it("should show the reading time and an update date only when it differs", () => {
    const { rerender } = render(
      <WritingPostHeader
        titleId="t"
        title="Title"
        excerpt="Lede"
        date="2026-11-29"
        updated="2026-11-30"
        readingMinutes={8}
        tags={["AI"]}
      />
    );
    expect(screen.getByText("Updated").nextElementSibling).toHaveTextContent("Nov 30, 2026");
    expect(screen.getByText("Reading time").nextElementSibling).toHaveTextContent("8 min read");

    rerender(
      <WritingPostHeader
        titleId="t"
        title="Title"
        excerpt="Lede"
        date="2026-11-29"
        updated="2026-11-29"
        readingMinutes={8}
        tags={[]}
      />
    );
    expect(screen.queryByText("Updated")).not.toBeInTheDocument();
    expect(screen.queryByText("Topics")).not.toBeInTheDocument();
  });
});

describe("WritingPostSources", () => {
  it("should list sources in order with their host", () => {
    render(
      <WritingPostSources
        sources={[
          { title: "The pull request", url: "https://github.com/vercel/ai/pull/25862" },
          { title: "A page", url: "https://www.w3.org/WAI/ARIA/apg/" },
        ]}
      />
    );
    const section = screen.getByRole("region", { name: "Sources" });
    const items = within(section).getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(within(items[0]).getByRole("link", { name: "The pull request" })).toHaveAttribute(
      "href",
      "https://github.com/vercel/ai/pull/25862"
    );
    expect(items[1]).toHaveTextContent("w3.org");
  });

  it("should render nothing without sources", () => {
    const { container } = render(<WritingPostSources sources={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("WritingPostRelated", () => {
  it("should group links under labelled headings and skip empty groups", () => {
    render(
      <WritingPostRelated
        related={{
          ...EMPTY,
          caseStudies: [{ label: "ci-kit", href: "/portfolio/ci-kit", meta: "Case study" }],
          posts: [{ label: "Another post", href: "/writing/another", meta: "Aug 28, 2026" }],
        }}
      />
    );
    const section = screen.getByRole("region", { name: "Related" });
    expect(
      within(section)
        .getAllByRole("heading", { level: 3 })
        .map((h) => h.textContent)
    ).toEqual(["Case studies", "Articles on the same topics"]);
    expect(screen.getByRole("link", { name: "ci-kit" })).toHaveAttribute(
      "href",
      "/portfolio/ci-kit"
    );
  });

  it("should render nothing when nothing is related", () => {
    const { container } = render(<WritingPostRelated related={EMPTY} />);
    expect(container).toBeEmptyDOMElement();
  });
});
