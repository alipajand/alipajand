import { fireEvent, render, screen, within } from "@testing-library/react";

import ErrorPage from "../../../app/error";
import { ERROR_DESCRIPTION, ERROR_RETRY_LABEL, ERROR_TITLE } from "data/errorPage";
import { NOT_FOUND_WAYS_ARIA_LABEL } from "data/notFound";
import { resetMotionPreferenceForTests } from "utils/motion/motionPreference";
import { installMatchMedia, installObservers } from "utils/motion/testEnvironment";

beforeEach(() => {
  installMatchMedia(false);
  installObservers();
  jest.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});

afterEach(() => {
  jest.restoreAllMocks();
  resetMotionPreferenceForTests();
});

describe("app/error", () => {
  it("should explain the failure in the main region and move focus there", async () => {
    render(<ErrorPage error={new Error("boom")} reset={jest.fn()} />);
    await screen.findByText(ERROR_DESCRIPTION);

    const main = screen.getByRole("main");
    expect(main).toHaveAttribute("id", "main-content");
    expect(main).toHaveFocus();
    expect(main).toHaveAccessibleName(ERROR_TITLE);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByText(ERROR_DESCRIPTION)).toBeInTheDocument();
    expect(screen.queryByText("boom")).not.toBeInTheDocument();
  });

  it("should retry the segment or lead home", async () => {
    const reset = jest.fn();
    render(<ErrorPage error={new Error("boom")} reset={reset} />);

    const ways = await screen.findByRole("navigation", { name: NOT_FOUND_WAYS_ARIA_LABEL });
    fireEvent.click(within(ways).getByRole("button", { name: new RegExp(ERROR_RETRY_LABEL) }));
    expect(reset).toHaveBeenCalledTimes(1);
    expect(within(ways).getByRole("link", { name: /Home/ })).toHaveAttribute("href", "/");
  });
});
