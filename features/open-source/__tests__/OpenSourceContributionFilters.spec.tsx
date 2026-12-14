import { act, fireEvent, render, screen, within } from "@testing-library/react";

import { OpenSourceContributionFilters } from "features/open-source/OpenSourceContributionFilters";

const ENTRIES = [
  {
    month: "2026-12",
    repository: "vercel/next.js",
    type: "production-fix",
    status: "open",
    text: "Router cache #102902",
  },
  {
    month: "2026-12",
    repository: "tt-a1i/archify",
    type: "reproduction",
    status: "open",
    text: "Workspace imports #1825",
  },
  {
    month: "2026-11",
    repository: "career-ops-hq/career-ops",
    type: "feature",
    status: "merged",
    text: "Kimi Code CLI #8038",
  },
  {
    month: "2026-11",
    repository: "career-ops-hq/career-ops",
    type: "",
    status: "closed",
    text: "Cafe parser #7959",
  },
];

const List = () => (
  <ol>
    {["2026-12", "2026-11"].map((month) => (
      <li key={month} data-month={month} data-testid={`month-${month}`}>
        <ol>
          {ENTRIES.filter((entry) => entry.month === month).map((entry) => (
            <li
              key={entry.text}
              data-contribution=""
              data-repository={entry.repository}
              data-type={entry.type}
              data-status={entry.status}
            >
              {entry.text}
            </li>
          ))}
        </ol>
      </li>
    ))}
  </ol>
);

const renderFilters = () =>
  render(
    <OpenSourceContributionFilters
      repositories={[
        { value: "vercel/next.js", label: "Next.js" },
        { value: "tt-a1i/archify", label: "tt-a1i/archify" },
        { value: "career-ops-hq/career-ops", label: "career-ops" },
      ]}
      types={[
        { value: "production-fix", label: "Production fix" },
        { value: "reproduction", label: "Reproduction" },
        { value: "feature", label: "Feature" },
      ]}
      total={ENTRIES.length}
    >
      <List />
    </OpenSourceContributionFilters>
  );

const shown = () =>
  ENTRIES.filter((entry) => !screen.getByText(entry.text).hidden).map(
    (entry) => entry.text.split(" #")[1]
  );

const status = () => screen.getByRole("status");

describe("OpenSourceContributionFilters", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/open-source");
  });

  it("should show every entry and the total before any filter is set", () => {
    renderFilters();
    expect(shown()).toEqual(["102902", "1825", "8038", "7959"]);
    expect(status()).toHaveTextContent("4 contributions");
    expect(screen.getByRole("search", { name: "Filter contributions" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Clear filters" })).toHaveAttribute(
      "aria-disabled",
      "true"
    );
  });

  it("should search every word, ignoring case and accents, and keep the query in the URL", () => {
    renderFilters();
    fireEvent.change(screen.getByLabelText("Search"), { target: { value: "cafe PARSER" } });

    expect(shown()).toEqual(["7959"]);
    expect(status()).toHaveTextContent("1 of 4 contributions");
    expect(window.location.search).toBe("?q=cafe+PARSER");
  });

  it("should filter by repository and type, and hide months with no match", () => {
    renderFilters();
    fireEvent.change(screen.getByLabelText("Repository"), {
      target: { value: "career-ops-hq/career-ops" },
    });
    expect(shown()).toEqual(["8038", "7959"]);
    expect(screen.getByTestId("month-2026-12")).not.toBeVisible();
    expect(screen.getByTestId("month-2026-11")).toBeVisible();

    fireEvent.change(screen.getByLabelText("Contribution type"), { target: { value: "feature" } });
    expect(shown()).toEqual(["8038"]);
    expect(new URLSearchParams(window.location.search).get("type")).toBe("feature");
  });

  it("should filter by status with radio buttons in a named group", () => {
    renderFilters();
    const group = screen.getByRole("group", { name: "Status" });
    expect(within(group).getByRole("radio", { name: "All" })).toBeChecked();

    fireEvent.click(within(group).getByRole("radio", { name: "Merged" }));
    expect(shown()).toEqual(["8038"]);
    expect(within(group).getByRole("radio", { name: "Merged" })).toBeChecked();
    expect(window.location.search).toBe("?status=merged");

    fireEvent.click(within(group).getByRole("radio", { name: "All" }));
    expect(shown()).toHaveLength(4);
    expect(window.location.search).toBe("");
  });

  it("should read filters from the URL on load and ignore invalid ones", () => {
    window.history.replaceState(
      null,
      "",
      "/open-source?status=open&repo=tt-a1i/archify&type=hack#contributions"
    );
    renderFilters();

    expect(shown()).toEqual(["1825"]);
    expect(screen.getByLabelText("Repository")).toHaveValue("tt-a1i/archify");
    expect(screen.getByLabelText("Contribution type")).toHaveValue("");
    expect(status()).toHaveTextContent("1 of 4 contributions");
  });

  it("should follow the URL back and forward", () => {
    renderFilters();
    act(() => {
      window.history.replaceState(null, "", "/open-source?status=closed");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(shown()).toEqual(["7959"]);
  });

  it("should replace history rather than push, and keep the hash and other parameters", () => {
    window.history.replaceState({ keep: true }, "", "/open-source?ref=home#contributions");
    const length = window.history.length;
    renderFilters();
    fireEvent.change(screen.getByLabelText("Search"), { target: { value: "kimi" } });

    expect(window.history.length).toBe(length);
    expect(window.history.state).toEqual({ keep: true });
    expect(`${window.location.search}${window.location.hash}`).toBe(
      "?ref=home&q=kimi#contributions"
    );
  });

  it("should offer a way out of an empty result, and clear everything", () => {
    renderFilters();
    fireEvent.change(screen.getByLabelText("Search"), { target: { value: "nothing like this" } });

    expect(shown()).toEqual([]);
    expect(status()).toHaveTextContent("0 of 4 contributions");
    expect(screen.getByText("No contributions match these filters.")).toBeInTheDocument();

    const [clear] = screen.getAllByRole("button", { name: "Clear filters" });
    expect(clear).not.toHaveAttribute("aria-disabled");
    fireEvent.click(screen.getAllByRole("button", { name: "Clear filters" })[1]);

    expect(shown()).toHaveLength(4);
    expect(screen.getByLabelText("Search")).toHaveValue("");
    expect(window.location.search).toBe("");
    expect(screen.queryByText("No contributions match these filters.")).not.toBeInTheDocument();
  });
});
