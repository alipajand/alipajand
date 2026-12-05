import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";

import { Button } from "components/hairline/Button/Button";
import { LiveRegion, useAnnouncer } from "components/hairline/LiveRegion/LiveRegion";
import { Popover } from "components/hairline/Popover/Popover";
import { Tabs } from "components/hairline/Tabs/Tabs";
import {
  DEFAULT_TOAST_DURATION,
  ToastRegion,
  TOAST_TONE_LABELS,
  useToasts,
} from "components/hairline/Toast/Toast";
import { Tooltip } from "components/hairline/Tooltip/Tooltip";
import { TOAST_DISMISS_LABEL, TOAST_REGION_LABEL } from "data/pageChrome";

const ITEMS = [
  { value: "preview", label: "Preview", content: <p>Preview panel</p> },
  { value: "code", label: "Code", content: <p>Code panel</p> },
  { value: "api", label: "API", content: <p>API panel</p> },
] as const;

describe("Tabs", () => {
  it("should wire tabs to panels and keep one tab in the tab order", () => {
    render(<Tabs label="Views" items={ITEMS} />);
    expect(screen.getByRole("tablist", { name: "Views" })).toBeInTheDocument();
    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((tab) => tab.tabIndex)).toEqual([0, -1, -1]);
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
    const panel = screen.getByRole("tabpanel", { name: "Preview" });
    expect(panel).toHaveTextContent("Preview panel");
    expect(tabs[0]).toHaveAttribute("aria-controls", panel.id);
    expect(screen.queryByText("Code panel")).not.toBeVisible();
  });

  it("should select as the arrow keys move when activation is automatic", () => {
    const onChange = jest.fn();
    render(<Tabs label="Views" items={ITEMS} onChange={onChange} />);
    const [first, second, third] = screen.getAllByRole("tab");
    first.focus();
    fireEvent.keyDown(first, { key: "ArrowRight" });
    expect(second).toHaveFocus();
    expect(second).toHaveAttribute("aria-selected", "true");
    expect(onChange).toHaveBeenLastCalledWith("code");
    fireEvent.keyDown(second, { key: "End" });
    expect(third).toHaveFocus();
    fireEvent.keyDown(third, { key: "ArrowRight" });
    expect(first).toHaveFocus();
    fireEvent.keyDown(first, { key: "ArrowLeft" });
    expect(third).toHaveAttribute("aria-selected", "true");
  });

  it("should only move focus until Enter when activation is manual", () => {
    render(<Tabs label="Views" items={ITEMS} activation="manual" defaultValue="code" />);
    const [first, second] = screen.getAllByRole("tab");
    second.focus();
    fireEvent.keyDown(second, { key: "Home" });
    expect(first).toHaveFocus();
    expect(first.tabIndex).toBe(0);
    expect(second).toHaveAttribute("aria-selected", "true");
    fireEvent.click(first);
    expect(first).toHaveAttribute("aria-selected", "true");
  });

  it("should follow a controlled value", () => {
    const Harness = () => {
      const [value, setValue] = useState<"preview" | "code" | "api">("api");
      return <Tabs label="Views" items={ITEMS} value={value} onChange={setValue} />;
    };
    render(<Harness />);
    expect(screen.getByRole("tab", { name: "API" })).toHaveAttribute("aria-selected", "true");
    fireEvent.click(screen.getByRole("tab", { name: "Code" }));
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Code panel");
  });
});

describe("Tooltip", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("should describe the trigger even while hidden", () => {
    render(
      <Tooltip content="Copies the snippet">
        <Button>Copy</Button>
      </Tooltip>
    );
    const button = screen.getByRole("button", { name: "Copy" });
    expect(button).toHaveAccessibleDescription("Copies the snippet");
    expect(screen.getByRole("tooltip", { hidden: true })).not.toBeVisible();
  });

  it("should show on focus and hide on Escape without moving focus", () => {
    render(
      <Tooltip content="Copies the snippet">
        <Button>Copy</Button>
      </Tooltip>
    );
    const button = screen.getByRole("button", { name: "Copy" });
    act(() => button.focus());
    expect(screen.getByRole("tooltip")).toBeVisible();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.getByRole("tooltip", { hidden: true })).not.toBeVisible();
    expect(button).toHaveFocus();
  });

  it("should show after the hover delay and hide when the pointer leaves", () => {
    render(
      <Tooltip content="Opens the docs" delay={200}>
        <a href="#docs">Docs</a>
      </Tooltip>
    );
    const anchor = screen.getByRole("link").parentElement!;
    fireEvent.pointerEnter(anchor, { pointerType: "mouse" });
    expect(screen.getByRole("tooltip", { hidden: true })).not.toBeVisible();
    act(() => jest.advanceTimersByTime(200));
    expect(screen.getByRole("tooltip")).toBeVisible();
    fireEvent.pointerLeave(anchor);
    expect(screen.getByRole("tooltip", { hidden: true })).not.toBeVisible();
  });
});

describe("Popover", () => {
  it("should connect the button to a named popover without script", () => {
    render(
      <Popover trigger="Details" title="Token">
        <p>Resolved value</p>
      </Popover>
    );
    const button = screen.getByRole("button", { name: "Details" });
    const popover = document.getElementById(button.getAttribute("popovertarget")!);
    expect(popover).toHaveAttribute("popover", "auto");
    expect(popover).toHaveAttribute("role", "dialog");
    expect(popover).toHaveAccessibleName("Token");
    expect(popover).toHaveTextContent("Resolved value");
  });
});

describe("ToastRegion", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  const Harness = ({ action = false }: { action?: boolean }) => {
    const { toasts, push, dismiss } = useToasts();
    return (
      <>
        <Button
          onClick={() =>
            push({
              message: "Settings saved",
              tone: "success",
              action: action
                ? { label: "Undo", onAction: () => push({ message: "Restored" }) }
                : undefined,
            })
          }
        >
          Save
        </Button>
        <ToastRegion toasts={toasts} onDismiss={dismiss} placement="inline" />
      </>
    );
  };

  it("should be a labelled polite region before any toast arrives", () => {
    render(<Harness />);
    const region = screen.getByRole("region", { name: TOAST_REGION_LABEL });
    expect(region.querySelector('[role="status"]')).toHaveAttribute("aria-live", "polite");
  });

  it("should announce, then dismiss itself after the duration", () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByRole("status")).toHaveTextContent(
      `${TOAST_TONE_LABELS.success}Settings saved`
    );
    act(() => jest.advanceTimersByTime(DEFAULT_TOAST_DURATION));
    expect(screen.queryByText("Settings saved")).toBeNull();
  });

  it("should hold the timer while hovered", () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    fireEvent.pointerEnter(screen.getByText("Settings saved").closest("li")!);
    act(() => jest.advanceTimersByTime(DEFAULT_TOAST_DURATION * 2));
    expect(screen.getByText("Settings saved")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: TOAST_DISMISS_LABEL }));
    expect(screen.queryByText("Settings saved")).toBeNull();
  });

  it("should keep a toast with an action until it is used", () => {
    render(<Harness action />);
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    act(() => jest.advanceTimersByTime(DEFAULT_TOAST_DURATION * 3));
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(screen.queryByText("Settings saved")).toBeNull();
    expect(screen.getByText("Restored")).toBeInTheDocument();
  });
});

describe("LiveRegion", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("should clear and re-announce a repeated message", () => {
    const Harness = () => {
      const [message, announce] = useAnnouncer();
      return (
        <>
          <Button onClick={() => announce("Copied")}>Copy</Button>
          <LiveRegion visuallyHidden>{message}</LiveRegion>
        </>
      );
    };
    render(<Harness />);
    const region = screen.getByRole("status");
    fireEvent.click(screen.getByRole("button"));
    act(() => jest.advanceTimersByTime(60));
    expect(region).toHaveTextContent("Copied");
    fireEvent.click(screen.getByRole("button"));
    expect(region).toHaveTextContent("");
    act(() => jest.advanceTimersByTime(60));
    expect(region).toHaveTextContent("Copied");
  });
});
