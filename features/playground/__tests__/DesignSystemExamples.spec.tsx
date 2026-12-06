import { act, fireEvent, render, screen, within } from "@testing-library/react";

import {
  ACCESSIBILITY_DISCLAIMER,
  ACCESSIBILITY_EXPERIMENTS,
  CONTRAST_LAB_COPY,
  DIALOG_COPY,
  FOCUS_RESTORE_COPY,
  LIVE_COPY,
  VALIDATION_COPY,
} from "data/designSystem/accessibilityLab";
import {
  COMPOSITION_EXPERIMENTS,
  CONFIRM_COPY,
  DASHBOARD_COPY,
  NOTIFICATION_COPY,
  SEARCH_COPY,
  SETTINGS_COPY,
  TABLE_COPY,
} from "data/designSystem/compositions";
import { CONTRAST_PAIRS, FOUNDATION_BLOCKS } from "data/designSystem/foundations";
import { formatRatio } from "features/playground/design-system/contrast";
import { DesignSystemLab } from "features/playground/design-system/DesignSystemLab";
import LabExample, {
  type LabExampleId,
} from "features/playground/design-system/examples/LabExample";
import { Foundations } from "features/playground/design-system/Foundations";
import { installMatchMedia, installObservers } from "utils/motion/testEnvironment";
import { contrastRatio, THEME_PALETTE } from "utils/theme/palette";

beforeEach(() => {
  installMatchMedia(false);
  installObservers();
  HTMLDialogElement.prototype.showModal = jest.fn(function (this: HTMLDialogElement) {
    this.open = true;
  });
  HTMLDialogElement.prototype.close = jest.fn(function (this: HTMLDialogElement) {
    this.open = false;
    this.dispatchEvent(new Event("close"));
  });
});

afterEach(() => jest.useRealTimers());

const advance = (ms: number) =>
  act(() => {
    jest.advanceTimersByTime(ms);
  });

describe("formatRatio", () => {
  it("should round down to two decimals so a near miss never reads as a pass", () => {
    expect(formatRatio(4.499)).toBe("4.49:1");
    expect(formatRatio(21)).toBe("21.00:1");
  });
});

describe("Foundations", () => {
  it("should render a labelled block for every foundation", () => {
    render(<Foundations />);
    for (const block of Object.values(FOUNDATION_BLOCKS)) {
      expect(screen.getByRole("region", { name: block.title })).toBeInTheDocument();
    }
  });

  it("should list both themes' values and computed ratios for every pair", () => {
    render(<Foundations />);
    const table = screen.getByRole("table", { name: FOUNDATION_BLOCKS.contrast.title });
    const rows = within(table).getAllByRole("row").slice(1);
    expect(rows).toHaveLength(CONTRAST_PAIRS.length);
    const [first] = CONTRAST_PAIRS;
    const ratio = contrastRatio(
      THEME_PALETTE.dark[first.foreground],
      THEME_PALETTE.dark[first.background]
    );
    expect(rows[0]).toHaveTextContent(formatRatio(ratio));
    expect(screen.getAllByText(THEME_PALETTE.light.ink).length).toBeGreaterThan(0);
  });
});

describe("DesignSystemLab sections", () => {
  it("should say plainly that automated checks don't prove conformance", () => {
    render(<DesignSystemLab />);
    expect(screen.getByText(ACCESSIBILITY_DISCLAIMER[1])).toBeInTheDocument();
    expect(ACCESSIBILITY_DISCLAIMER[1]).toMatch(/do not prove WCAG conformance/);
  });

  it("should render a server frame for every experiment with its notes", () => {
    render(<DesignSystemLab />);
    for (const experiment of [...ACCESSIBILITY_EXPERIMENTS, ...COMPOSITION_EXPERIMENTS]) {
      const frame = screen.getByRole("region", { name: experiment.title });
      expect(within(frame).getByText(experiment.notes[0])).toBeInTheDocument();
      expect(frame.querySelector("[data-island]")).toHaveAttribute("data-island", "static");
    }
  });
});

describe("LabExample", () => {
  const ids: LabExampleId[] = [
    "motion",
    ...ACCESSIBILITY_EXPERIMENTS.map((experiment) => experiment.id),
    ...COMPOSITION_EXPERIMENTS.map((experiment) => experiment.id),
  ];

  it.each(ids)("should render %s", (id) => {
    const { container } = render(<LabExample example={id} />);
    expect(container.firstElementChild).not.toBeNull();
  });

  it("should log focus stops in the keyboard example", () => {
    render(<LabExample example="a11y-keyboard" />);
    fireEvent.focus(screen.getByRole("button", { name: "A button" }));
    expect(screen.getByRole("listitem")).toHaveTextContent("A button (button)");
    fireEvent.click(screen.getByRole("button", { name: "Clear log" }));
    expect(screen.queryByRole("listitem")).not.toBeInTheDocument();
  });

  it("should move focus to the next item, then the heading, when items are removed", () => {
    render(<LabExample example="a11y-focus-restore" />);
    const [first, second] = FOCUS_RESTORE_COPY.items;
    fireEvent.click(screen.getByRole("button", { name: `Remove ${first}` }));
    expect(screen.getByRole("button", { name: `Remove ${second}` })).toHaveFocus();
    for (const item of FOCUS_RESTORE_COPY.items.slice(1)) {
      fireEvent.click(screen.getByRole("button", { name: `Remove ${item}` }));
    }
    expect(screen.getByRole("heading", { name: FOCUS_RESTORE_COPY.heading })).toHaveFocus();
    fireEvent.click(screen.getByRole("button", { name: FOCUS_RESTORE_COPY.reset }));
    expect(screen.getAllByRole("listitem")).toHaveLength(FOCUS_RESTORE_COPY.items.length);
  });

  it("should report focus moving into the dialog and back to the opener", () => {
    render(<LabExample example="a11y-dialog" />);
    const opener = screen.getByRole("button", { name: DIALOG_COPY.open });
    fireEvent.click(opener);
    fireEvent.focusIn(screen.getByRole("textbox", { name: DIALOG_COPY.field, hidden: true }));
    expect(screen.getByText(/^Dialog open\. Focus is on: Project name/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: DIALOG_COPY.cancel, hidden: true }));
    fireEvent.focusIn(opener);
    expect(
      screen.getByText(/^Dialog closed\. Focus returned to: Rename project/)
    ).toBeInTheDocument();
  });

  it("should summarise errors, mark fields invalid and focus the summary", () => {
    render(<LabExample example="a11y-validation" />);
    fireEvent.click(screen.getByRole("button", { name: VALIDATION_COPY.submit }));
    const summary = screen.getByRole("heading", {
      name: VALIDATION_COPY.summaryTitle(3),
    }).parentElement!;
    expect(summary).toHaveFocus();
    expect(within(summary).getByRole("link", { name: VALIDATION_COPY.nameError })).toHaveAttribute(
      "href",
      "#validation-name"
    );
    const email = screen.getByRole("textbox", { name: /Email/ });
    expect(email).toHaveAttribute("aria-invalid", "true");
    expect(email).toHaveAccessibleDescription(
      `${VALIDATION_COPY.emailHint} ${VALIDATION_COPY.emailMissing}`
    );
    expect(screen.getByRole("checkbox")).toHaveAccessibleDescription(VALIDATION_COPY.termsError);

    fireEvent.change(screen.getByRole("textbox", { name: /Full name/ }), {
      target: { value: "Sam Rivera" },
    });
    fireEvent.change(email, { target: { value: "sam@" } });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: VALIDATION_COPY.submit }));
    expect(screen.getByRole("link", { name: VALIDATION_COPY.emailInvalid })).toBeInTheDocument();
    fireEvent.change(email, { target: { value: "sam@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: VALIDATION_COPY.submit }));
    expect(screen.getByText(VALIDATION_COPY.success)).toBeInTheDocument();
  });

  it("should send each action's message to the live region and log it", () => {
    jest.useFakeTimers();
    render(<LabExample example="a11y-live" />);
    const [action] = LIVE_COPY.actions;
    fireEvent.click(screen.getByRole("button", { name: action.label }));
    advance(100);
    expect(screen.getByRole("status")).toHaveTextContent(action.message);
    expect(screen.getByRole("listitem")).toHaveTextContent(action.message);
  });

  it("should compute the ratio for the chosen tokens and theme", () => {
    render(<LabExample example="a11y-contrast" />);
    fireEvent.change(screen.getByRole("combobox", { name: CONTRAST_LAB_COPY.foreground }), {
      target: { value: "rule" },
    });
    fireEvent.click(screen.getByRole("radio", { name: "Light" }));
    const ratio = contrastRatio(THEME_PALETTE.light.rule, THEME_PALETTE.light.ink);
    expect(screen.getByRole("status")).toHaveTextContent(formatRatio(ratio));
    expect(screen.getByText(/Body text/)).toHaveTextContent(CONTRAST_LAB_COPY.fail);
  });

  it("should report the reduced-motion preference", () => {
    installMatchMedia(true);
    render(<LabExample example="a11y-motion" />);
    expect(screen.getByText("reduce")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Move the marker" }));
    expect(screen.getByRole("button", { name: "Move the marker" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });

  it("should resize the wrapping box and flip direction in the RTL example", () => {
    const { unmount } = render(<LabExample example="a11y-wrapping" />);
    fireEvent.change(screen.getByRole("slider"), { target: { value: "200" } });
    expect(screen.getByRole("textbox").closest("[style]")).toHaveStyle({ inlineSize: "200px" });
    unmount();
    render(<LabExample example="a11y-rtl" />);
    const box = screen.getByRole("searchbox").closest("[dir]")!;
    expect(box).toHaveAttribute("dir", "rtl");
    fireEvent.click(screen.getByRole("radio", { name: "Left to right" }));
    expect(box).toHaveAttribute("dir", "ltr");
  });

  it("should validate, save and fail the settings form", () => {
    jest.useFakeTimers();
    render(<LabExample example="composition-settings" />);
    const name = screen.getByRole("textbox", { name: /Display name/ });
    fireEvent.change(name, { target: { value: " " } });
    fireEvent.click(screen.getByRole("button", { name: SETTINGS_COPY.save }));
    expect(name).toHaveAttribute("aria-invalid", "true");
    expect(name).toHaveFocus();

    fireEvent.change(name, { target: { value: "Sam" } });
    fireEvent.click(screen.getByRole("button", { name: SETTINGS_COPY.save }));
    expect(screen.getByRole("button", { name: /Save changes/ })).toHaveAttribute(
      "aria-busy",
      "true"
    );
    advance(1000);
    expect(screen.getByText(SETTINGS_COPY.saved)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("switch", { name: SETTINGS_COPY.fail }));
    fireEvent.click(screen.getByRole("button", { name: SETTINGS_COPY.save }));
    advance(1000);
    expect(screen.getByRole("heading", { name: SETTINGS_COPY.failedTitle })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: SETTINGS_COPY.retry })).toBeInTheDocument();
    expect(screen.getByRole("switch", { name: SETTINGS_COPY.fail })).not.toBeChecked();
  });

  it("should filter services, announce the count and clear back to the search field", () => {
    jest.useFakeTimers();
    render(<LabExample example="composition-search" />);
    const search = screen.getByRole("searchbox", { name: SEARCH_COPY.search });
    fireEvent.change(search, { target: { value: "api" } });
    advance(600);
    expect(screen.getByRole("status")).toHaveTextContent("1 of 5 services");
    fireEvent.change(search, { target: { value: "nothing-matches" } });
    expect(screen.getByRole("heading", { name: SEARCH_COPY.emptyTitle })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: SEARCH_COPY.clear }));
    expect(search).toHaveValue("");
    expect(search).toHaveFocus();
    fireEvent.change(screen.getByRole("combobox", { name: SEARCH_COPY.owner }), {
      target: { value: "Platform" },
    });
    advance(600);
    expect(screen.getByRole("status")).toHaveTextContent("2 of 5 services");
  });

  it("should page through sorted deploys and return to page one on sort", () => {
    render(<LabExample example="composition-table" />);
    const table = screen.getByRole("table", { name: new RegExp(TABLE_COPY.caption) });
    expect(within(table).getAllByRole("row")).toHaveLength(TABLE_COPY.pageSize + 1);
    fireEvent.click(screen.getByRole("button", { name: "Page 2" }));
    expect(screen.getByRole("button", { name: "Page 2" })).toHaveAttribute("aria-current", "page");
    fireEvent.click(within(table).getByRole("button", { name: /Duration/ }));
    expect(screen.getByRole("button", { name: "Page 1" })).toHaveAttribute("aria-current", "page");
  });

  it("should confirm a delete, offer undo and keep everything on cancel", () => {
    render(<LabExample example="composition-confirm" />);
    const [first] = CONFIRM_COPY.projects;
    fireEvent.click(screen.getByRole("button", { name: CONFIRM_COPY.delete(first) }));
    fireEvent.click(screen.getByRole("button", { name: CONFIRM_COPY.cancel, hidden: true }));
    expect(screen.getByRole("button", { name: CONFIRM_COPY.delete(first) })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: CONFIRM_COPY.delete(first) }));
    fireEvent.click(screen.getByRole("button", { name: CONFIRM_COPY.confirm, hidden: true }));
    expect(
      screen.queryByRole("button", { name: CONFIRM_COPY.delete(first) })
    ).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: CONFIRM_COPY.heading })).toHaveFocus();
    fireEvent.click(screen.getByRole("button", { name: CONFIRM_COPY.undo }));
    expect(screen.getByRole("button", { name: CONFIRM_COPY.delete(first) })).toBeInTheDocument();
  });

  it("should send, stack and clear notifications", () => {
    render(<LabExample example="composition-notifications" />);
    fireEvent.click(screen.getByRole("switch", { name: NOTIFICATION_COPY.withAction }));
    fireEvent.click(screen.getByRole("button", { name: NOTIFICATION_COPY.send.error }));
    fireEvent.click(screen.getByRole("button", { name: NOTIFICATION_COPY.send.info }));
    const region = screen.getByRole("region", { name: NOTIFICATION_COPY.regionLabel });
    expect(within(region).getAllByRole("listitem")).toHaveLength(2);
    expect(within(region).getAllByRole("button", { name: NOTIFICATION_COPY.action })).toHaveLength(
      2
    );
    fireEvent.click(screen.getByRole("button", { name: NOTIFICATION_COPY.clear }));
    expect(within(region).queryAllByRole("listitem")).toHaveLength(0);
  });

  it("should swap the dashboard for skeletons while loading", () => {
    render(<LabExample example="composition-dashboard" />);
    expect(screen.getByText(DASHBOARD_COPY.tiles[0].label)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("switch", { name: DASHBOARD_COPY.loading }));
    expect(screen.queryByText(DASHBOARD_COPY.tiles[0].label)).not.toBeInTheDocument();
    expect(screen.getByText(DASHBOARD_COPY.loadingLabel)).toBeInTheDocument();
  });

  it("should play the motion demo with the chosen curve", () => {
    render(<LabExample example="motion" />);
    fireEvent.change(screen.getByRole("combobox", { name: "Curve" }), {
      target: { value: "enter" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    expect(screen.getByRole("button", { name: "Back to start" })).toBeInTheDocument();
    expect(document.querySelector("[data-moved='true'] span")).toHaveStyle({
      transitionTimingFunction: "var(--ease-enter)",
    });
  });
});
