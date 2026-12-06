import { act, fireEvent, render, screen, within } from "@testing-library/react";

import { CACHE_COPY, CACHE_POLICY_LABELS } from "data/architectureLab/caching";
import { PATTERN_COPY, PATTERN_LABELS } from "data/architectureLab/components";
import { LIFECYCLE_EVENT_LABELS } from "data/architectureLab/requests";
import {
  CONFLICT_COPY,
  DELETION_COPY,
  DELETION_ITEMS,
  OFFLINE_COPY,
  SUBMIT_COPY,
  SUBMIT_GUARD_LABELS,
} from "data/architectureLab/resilience";
import { NAVIGATION_COPY, SEGMENT_OUTCOME_LABELS } from "data/architectureLab/routing";
import CacheLab from "features/playground/architecture/caching/CacheLab";
import PatternsLab from "features/playground/architecture/components/PatternsLab";
import LifecycleLab from "features/playground/architecture/requests/LifecycleLab";
import RaceLab from "features/playground/architecture/requests/RaceLab";
import ConflictLab from "features/playground/architecture/resilience/ConflictLab";
import DeletionLab from "features/playground/architecture/resilience/DeletionLab";
import OfflineLab from "features/playground/architecture/resilience/OfflineLab";
import SubmitLab from "features/playground/architecture/resilience/SubmitLab";
import NavigationLab from "features/playground/architecture/routing/NavigationLab";

const button = (name: string | RegExp) => screen.getByRole("button", { name });

describe("LifecycleLab", () => {
  it("only enables the events the current state allows", () => {
    render(<LifecycleLab />);
    expect(button(LIFECYCLE_EVENT_LABELS.resolve)).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(button(LIFECYCLE_EVENT_LABELS.start));
    expect(button(LIFECYCLE_EVENT_LABELS.resolve)).not.toHaveAttribute("aria-disabled");
    expect(button(LIFECYCLE_EVENT_LABELS.retry)).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(button(LIFECYCLE_EVENT_LABELS.timeout));
    expect(button(LIFECYCLE_EVENT_LABELS.retry)).not.toHaveAttribute("aria-disabled");
    expect(button(LIFECYCLE_EVENT_LABELS.cancel)).toHaveAttribute("aria-disabled", "true");
  });
});

describe("RaceLab", () => {
  it("shows the naive search on the wrong results and the guarded ones on the right ones", () => {
    render(<RaceLab />);
    const naive = screen.getByRole("region", { name: "Write every response" });
    expect(within(naive).getByText("Results don't match the input")).toBeInTheDocument();
    expect(screen.getAllByText("Results match the input")).toHaveLength(2);
  });
});

describe("CacheLab", () => {
  it("shares one request between two components that mount together", () => {
    render(<CacheLab />);
    fireEvent.click(button("Mount A"));
    fireEvent.click(button("Mount B"));
    fireEvent.click(button("Advance 1 s"));
    expect(
      screen.getByText(/^1 requests · 0 fresh hits · 0 stale hits · 1 shared$/)
    ).toBeInTheDocument();
    expect(screen.getAllByText(CACHE_COPY.shows(1))).toHaveLength(2);
  });

  it("sends one request per component without a cache", () => {
    render(<CacheLab />);
    fireEvent.click(screen.getByRole("radio", { name: CACHE_POLICY_LABELS.none }));
    fireEvent.click(button("Mount A"));
    fireEvent.click(button("Mount B"));
    fireEvent.click(button("Advance 1 s"));
    expect(screen.getByText(/^2 requests/)).toBeInTheDocument();
  });
});

describe("NavigationLab", () => {
  it("keeps the dashboard layout and shows its fallback on a slow navigation", () => {
    render(<NavigationLab />);
    expect(screen.getByText("app/dashboard/layout.tsx").parentElement).toHaveTextContent(
      SEGMENT_OUTCOME_LABELS.kept
    );
    expect(screen.getByText(/^The fallback from app\/dashboard\/loading\.tsx/)).toBeInTheDocument();
    fireEvent.change(screen.getByRole("combobox", { name: NAVIGATION_COPY.to }), {
      target: { value: "/dashboard" },
    });
    expect(screen.getByText(NAVIGATION_COPY.same)).toBeInTheDocument();
  });
});

describe("PatternsLab", () => {
  it("lets a controlled accordion's parent open every item", () => {
    render(<PatternsLab />);
    fireEvent.click(screen.getByRole("tab", { name: PATTERN_LABELS.controlled }));
    fireEvent.click(button(PATTERN_COPY.openAll));
    const panel = screen.getByRole("tabpanel");
    for (const trigger of within(panel).getAllByRole("button", { expanded: true })) {
      expect(trigger).toHaveAttribute("aria-expanded", "true");
    }
    expect(within(panel).getAllByRole("button", { expanded: true })).toHaveLength(3);
  });

  it("moves focus between compound triggers with the arrow keys and keeps one item open", () => {
    render(<PatternsLab />);
    fireEvent.click(screen.getByRole("tab", { name: PATTERN_LABELS.compound }));
    const panel = screen.getByRole("tabpanel");
    const [billing, notifications] = within(panel).getAllByRole("button");
    billing.focus();
    fireEvent.keyDown(billing, { key: "ArrowDown" });
    expect(notifications).toHaveFocus();
    fireEvent.click(notifications);
    expect(notifications).toHaveAttribute("aria-expanded", "true");
    expect(billing).toHaveAttribute("aria-expanded", "false");
  });
});

describe("DeletionLab", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("hides a row at once and restores it with Undo before any request is sent", () => {
    render(<DeletionLab />);
    const [first] = DELETION_ITEMS;
    fireEvent.click(button(DELETION_COPY.deleteName(first.label)));
    expect(
      screen.queryByRole("button", { name: DELETION_COPY.deleteName(first.label) })
    ).toBeNull();
    fireEvent.click(button(DELETION_COPY.undo));
    expect(button(DELETION_COPY.deleteName(first.label))).toBeInTheDocument();
    expect(screen.queryByText(`DELETE ${first.label}`)).toBeNull();
  });

  it("sends the delete when the undo window closes", () => {
    render(<DeletionLab />);
    const [first] = DELETION_ITEMS;
    fireEvent.click(button(DELETION_COPY.deleteName(first.label)));
    act(() => jest.advanceTimersByTime(6000));
    expect(screen.getByText(`server deleted ${first.label}`)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: DELETION_COPY.undo })).toBeNull();
  });
});

describe("SubmitLab", () => {
  it("creates one order only with an idempotency key", () => {
    render(<SubmitLab />);
    const key = screen.getByRole("region", { name: SUBMIT_GUARD_LABELS.key });
    expect(within(key).getByText(SUBMIT_COPY.orders(1))).toBeInTheDocument();
    const none = screen.getByRole("region", { name: SUBMIT_GUARD_LABELS.none });
    expect(within(none).getByText(SUBMIT_COPY.orders(3))).toBeInTheDocument();
    fireEvent.click(screen.getByRole("switch", { name: SUBMIT_COPY.lose }));
    const lock = screen.getByRole("region", { name: SUBMIT_GUARD_LABELS.lock });
    expect(within(lock).getByText(SUBMIT_COPY.orders(1))).toBeInTheDocument();
  });
});

describe("ConflictLab", () => {
  it("refuses a save based on an old version and keeps the draft", () => {
    render(<ConflictLab />);
    fireEvent.change(screen.getByRole("textbox", { name: CONFLICT_COPY.field("A") }), {
      target: { value: "From A" },
    });
    fireEvent.click(button(CONFLICT_COPY.saveName("A")));
    fireEvent.change(screen.getByRole("textbox", { name: CONFLICT_COPY.field("B") }), {
      target: { value: "From B" },
    });
    fireEvent.click(button(CONFLICT_COPY.saveName("B")));
    expect(screen.getByText(CONFLICT_COPY.result.conflict)).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: CONFLICT_COPY.field("B") })).toHaveValue("From B");
    expect(screen.getByText(CONFLICT_COPY.lost(0))).toBeInTheDocument();
  });
});

describe("OfflineLab", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("stores a resent item twice without keys and once with them", () => {
    render(<OfflineLab />);
    fireEvent.click(button(OFFLINE_COPY.dropReply));
    act(() => jest.advanceTimersByTime(2000));
    expect(screen.getByText(OFFLINE_COPY.duplicates(0))).toBeInTheDocument();
    fireEvent.click(screen.getByRole("switch", { name: OFFLINE_COPY.keys }));
    fireEvent.click(button(OFFLINE_COPY.dropReply));
    act(() => jest.advanceTimersByTime(2000));
    expect(screen.getByText(OFFLINE_COPY.duplicates(1))).toBeInTheDocument();
  });

  it("keeps items added offline as pending until the connection returns", () => {
    render(<OfflineLab />);
    fireEvent.click(screen.getByRole("switch", { name: OFFLINE_COPY.online }));
    fireEvent.click(button(OFFLINE_COPY.add("Milk")));
    act(() => jest.advanceTimersByTime(3000));
    expect(screen.getByText(OFFLINE_COPY.pending)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("switch", { name: OFFLINE_COPY.online }));
    act(() => jest.advanceTimersByTime(2000));
    expect(screen.queryByText(OFFLINE_COPY.pending)).toBeNull();
  });
});
