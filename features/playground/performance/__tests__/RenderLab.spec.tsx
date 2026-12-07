import { act, fireEvent, render, screen } from "@testing-library/react";

import { RUN_LABELS, STOP_REASONS } from "data/performanceLab/lab";
import { RENDER_ACTION_LABELS } from "data/performanceLab/rendering";
import { clearResults } from "features/playground/performance/measure/runs";
import { afterNextFrame, breathe } from "features/playground/performance/measure/timing";
import RenderLab from "features/playground/performance/rendering/RenderLab";

jest.mock("features/playground/performance/measure/timing", () => ({
  ...jest.requireActual("features/playground/performance/measure/timing"),
  afterNextFrame: jest.fn(),
  breathe: jest.fn(),
}));

const frames = jest.mocked(afterNextFrame);
const pauses = jest.mocked(breathe);

let endPause: () => void = () => {};

beforeEach(() => {
  frames.mockReset().mockResolvedValue(0);
  pauses.mockReset().mockImplementation(
    () =>
      new Promise<void>((resolve) => {
        endPause = resolve;
      })
  );
});

afterEach(() => {
  act(() => clearResults());
});

const settle = () => act(async () => {});

describe("RenderLab", () => {
  it("runs no further trials once Stop is pressed and returns focus to the action", async () => {
    render(<RenderLab />);
    const action = screen.getByRole("button", { name: RENDER_ACTION_LABELS.parent });

    fireEvent.click(action);
    await settle();
    expect(frames).toHaveBeenCalledTimes(1);

    const stop = screen.getByRole("button", { name: RUN_LABELS.stop });
    stop.focus();
    fireEvent.click(stop);
    await act(async () => endPause());

    expect(frames).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: RUN_LABELS.stop })).not.toBeInTheDocument();
    expect(screen.getByText(STOP_REASONS.cancelled)).toBeInTheDocument();
    expect(action).toHaveFocus();
  });

  it("returns focus to the action when the run finishes while Stop has focus", async () => {
    render(<RenderLab />);
    const action = screen.getByRole("button", { name: RENDER_ACTION_LABELS.item });

    fireEvent.click(action);
    await settle();
    screen.getByRole("button", { name: RUN_LABELS.stop }).focus();
    for (let trial = 0; trial < 6; trial += 1) {
      await act(async () => endPause());
    }

    expect(screen.queryByRole("button", { name: RUN_LABELS.stop })).not.toBeInTheDocument();
    expect(frames).toHaveBeenCalledTimes(6);
    expect(action).toHaveFocus();
  });
});
