import { render, screen, within } from "@testing-library/react";

import { QualityPageContent } from "features/quality/QualityPageContent";
import {
  QUALITY_CI_STATES,
  QUALITY_HISTORY,
  QUALITY_RELIABILITY,
  QUALITY_SECTIONS,
  QUALITY_TITLE,
} from "data/quality";
import { QUALITY_SNAPSHOT, shortSha } from "utils/quality";
import type { QualitySnapshot } from "utils/qualitySnapshot";

const collected = new Date(QUALITY_SNAPSHOT.collectedAt);

const renderPage = (snapshot: QualitySnapshot = QUALITY_SNAPSHOT, now = collected) =>
  render(<QualityPageContent snapshot={snapshot} now={now} />);

describe("QualityPageContent", () => {
  it("should title the page and link the measured commit", () => {
    renderPage();
    expect(screen.getByRole("heading", { level: 1, name: QUALITY_TITLE })).toBeInTheDocument();
    const header = document.querySelector("main > header") as HTMLElement;
    const commit = within(header).getByRole("link", {
      name: shortSha(QUALITY_SNAPSHOT.commit.sha),
    });
    expect(commit).toHaveAttribute(
      "href",
      `https://github.com/alipajand/alipajand/commit/${QUALITY_SNAPSHOT.commit.sha}`
    );
  });

  it("should give every section a heading and an entry in the section index", () => {
    renderPage();
    const index = screen.getByRole("navigation", { name: "Sections on this page" });
    for (const section of Object.values(QUALITY_SECTIONS)) {
      expect(screen.getByRole("heading", { level: 2, name: section.title })).toBeInTheDocument();
      expect(within(index).getByRole("link", { name: section.title })).toHaveAttribute(
        "href",
        `#${section.id}`
      );
    }
  });

  it("should caption every table and give it column and row headers", () => {
    renderPage();
    const tables = screen.getAllByRole("table", { hidden: true });
    expect(tables.length).toBeGreaterThan(0);
    for (const table of tables) {
      expect(table.querySelector("caption")?.textContent?.trim()).toBeTruthy();
      expect(table.querySelectorAll('thead th[scope="col"]').length).toBeGreaterThan(0);
      for (const row of table.querySelectorAll("tbody tr")) {
        expect(row.querySelector('th[scope="row"]')).not.toBeNull();
      }
    }
  });

  it("should label each figure at a glance as measured or reported", () => {
    renderPage();
    const glance = document.getElementById(QUALITY_SECTIONS.glance.id);
    const items = glance?.querySelectorAll("dd") ?? [];
    expect(items.length).toBeGreaterThan(0);
    for (const item of items) expect(item.querySelector("[data-evidence]")).not.toBeNull();
  });

  it("should show the measured unit test count from the snapshot", () => {
    renderPage();
    const { passed, tests } = QUALITY_SNAPSHOT.unit;
    expect(
      screen.getByText(
        `${passed.toLocaleString("en-US")} of ${tests.toLocaleString("en-US")} passing`
      )
    ).toBeInTheDocument();
  });

  it("should say when the snapshot is stale and stay quiet while it is recent", () => {
    const { unmount } = renderPage();
    expect(screen.queryByRole("note")).toBeNull();
    unmount();

    renderPage(QUALITY_SNAPSHOT, new Date(collected.getTime() + 90 * 86_400_000));
    expect(screen.getByRole("note")).toHaveTextContent("90 days old");
  });

  it("should explain missing CI runs instead of showing an empty table", () => {
    const unreachable = {
      ...QUALITY_SNAPSHOT,
      verification: { ...QUALITY_SNAPSHOT.verification, runs: null },
    };
    const { unmount } = renderPage(unreachable);
    expect(screen.getByText(QUALITY_RELIABILITY.runsUnavailable)).toBeInTheDocument();
    expect(screen.getByText(QUALITY_CI_STATES.unavailable)).toBeInTheDocument();
    unmount();

    const none = {
      ...QUALITY_SNAPSHOT,
      verification: { ...QUALITY_SNAPSHOT.verification, runs: [] },
    };
    renderPage(none);
    expect(screen.getByText(QUALITY_RELIABILITY.runsNone)).toBeInTheDocument();
  });

  it("should list the history once there is more than one snapshot", () => {
    const [latest] = QUALITY_SNAPSHOT.history.slice(-1);
    const earlier = { ...latest, sha: "0".repeat(40), collectedAt: "2026-11-01T12:00:00.000Z" };
    renderPage({ ...QUALITY_SNAPSHOT, history: [earlier, latest] });
    const table = screen.getByRole("table", { name: /Earlier snapshots/ });
    expect(within(table).getAllByRole("row")).toHaveLength(3);
    expect(screen.queryByText(QUALITY_HISTORY.single)).toBeNull();
  });
});
