import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";

import CiPlannerSimulator from "features/ci-kit/CiPlannerSimulator";
import { CiPlannerIsland } from "features/ci-kit/CiPlannerIsland";
import { CiPlannerSection } from "features/ci-kit/CiPlannerSection";
import { CI_COMPARISON_COPY, CI_PLANNER_COPY } from "data/ciKitSimulation";
import { resetMotionPreferenceForTests, setMotionPaused } from "utils/motion/motionPreference";
import { installMatchMedia, installObservers } from "utils/motion/testEnvironment";

const DOCS = "docs/getting-started.md";
const UTILS = "packages/utils/src/format-date.ts";
const SCRIPT = "scripts/seed-demo.sh";
const WORKFLOW = ".github/workflows/ci.yml";

/** requestAnimationFrame driven by hand, with a clock that advances one 60Hz frame per tick. */
const installClock = () => {
  let now = 1000;
  let next = 1;
  const queue = new Map<number, FrameRequestCallback>();
  window.requestAnimationFrame = (callback) => {
    const id = next++;
    queue.set(id, callback);
    return id;
  };
  window.cancelAnimationFrame = (id) => {
    queue.delete(id);
  };
  return {
    flush: () => {
      now += 1000 / 60;
      const callbacks = Array.from(queue.values());
      queue.clear();
      callbacks.forEach((callback) => callback(now));
    },
    pending: () => queue.size,
  };
};

let frames: ReturnType<typeof installClock>;

beforeEach(() => {
  window.localStorage.clear();
  resetMotionPreferenceForTests();
  installMatchMedia(false);
  installObservers();
  frames = installClock();
});

const graph = () => document.querySelector<HTMLElement>("[data-playback]")!;
const status = () => screen.getByRole("status");
const checkbox = (path: string) => screen.getByRole("checkbox", { name: new RegExp(path) });
const button = (name: string) => screen.getByRole("button", { name });
const requiredList = () =>
  screen.getByRole("list", { name: new RegExp(`^${CI_PLANNER_COPY.requiredHeading}`) });

/** Runs the frame loop until the propagation stops playing, or gives up. */
const playToEnd = () => {
  for (let index = 0; index < 400 && graph().dataset.playback === "playing"; index += 1) {
    act(() => {
      frames.flush();
    });
  }
};

describe("CiPlannerSection without JavaScript", () => {
  it("renders the default change in full, with disabled controls and the evidence labels", () => {
    const html = renderToStaticMarkup(<CiPlannerSection />);
    expect(html).not.toMatch(/<button/);
    expect(html).toContain(CI_PLANNER_COPY.noScript);
    expect(html).toContain(CI_COMPARISON_COPY.caption);
    expect(html).toContain("Simulated");
    expect(html).toMatch(/<fieldset[^>]*disabled/);
    for (const job of ["Utilities tests", "UI tests", "Web app tests", "Docs link check"]) {
      expect(html).toContain(job);
    }
    expect(html).toContain("Impact plan: 4 of 8 jobs required, 4 skipped.");
  });
});

describe("CiPlannerSimulator", () => {
  it("starts on the default change's result, without animating", () => {
    render(<CiPlannerSimulator />);
    expect(checkbox(UTILS)).toBeChecked();
    expect(graph()).toHaveAttribute("data-playback", "idle");
    expect(button(CI_PLANNER_COPY.replay)).toBeEnabled();
    expect(within(requiredList()).getAllByRole("listitem")).toHaveLength(4);
    expect(status()).toHaveTextContent("");
  });

  it("plays the propagation after a change, announces the plan, and can pause and step", () => {
    render(<CiPlannerSimulator />);
    fireEvent.click(checkbox(UTILS));
    fireEvent.click(checkbox(DOCS));
    expect(status()).toHaveTextContent("Impact plan: 2 of 8 jobs required, 6 skipped.");

    fireEvent.click(checkbox(UTILS));
    expect(graph()).toHaveAttribute("data-playback", "playing");
    expect(graph()).toHaveAttribute("data-through", "0");

    fireEvent.click(button(CI_PLANNER_COPY.pause));
    expect(graph()).toHaveAttribute("data-playback", "paused");
    act(() => {
      frames.flush();
    });
    expect(graph()).toHaveAttribute("data-through", "0");

    fireEvent.click(button(CI_PLANNER_COPY.stepForward));
    expect(graph()).toHaveAttribute("data-through", "1");
    expect(status()).toHaveTextContent(
      /^Step 2 of 3: 1 dependency away: Shared UI, through Shared utilities\.$/
    );
    fireEvent.click(button(CI_PLANNER_COPY.stepBack));
    expect(graph()).toHaveAttribute("data-through", "0");
    fireEvent.click(button(CI_PLANNER_COPY.showAll));
    expect(graph()).toHaveAttribute("data-through", "2");
    expect(button(CI_PLANNER_COPY.stepForward)).toHaveAttribute("aria-disabled", "true");
  });

  it("plays every step to the end on the frame loop, then offers a replay", () => {
    render(<CiPlannerSimulator />);
    fireEvent.click(checkbox(UTILS));
    fireEvent.click(checkbox(UTILS));
    expect(graph()).toHaveAttribute("data-playback", "playing");
    playToEnd();
    expect(graph()).toHaveAttribute("data-through", "2");
    fireEvent.click(button(CI_PLANNER_COPY.replay));
    expect(graph()).toHaveAttribute("data-through", "0");
    expect(graph()).toHaveAttribute("data-playback", "playing");
  });

  it("keeps a text version of the plan in the DOM: each job, its state and its reason", () => {
    render(<CiPlannerSimulator />);
    const required = within(requiredList()).getAllByRole("listitem");
    expect(required.map((item) => item.textContent)).toEqual(
      expect.arrayContaining([expect.stringMatching(/^Web app tests Required/)])
    );
    const skipped = screen.getByRole("list", {
      name: new RegExp(`^${CI_PLANNER_COPY.skippedHeading}`),
    });
    expect(within(skipped).getByText("API tests").closest("li")).toHaveTextContent(/Skipped/);
  });

  it("runs every job when a file has no owner or the CI configuration changes", () => {
    render(<CiPlannerSimulator />);
    fireEvent.click(checkbox(SCRIPT));
    expect(status()).toHaveTextContent("Full plan: all 8 jobs run.");
    expect(within(requiredList()).getAllByRole("listitem")).toHaveLength(8);
    expect(screen.getByText(CI_PLANNER_COPY.noneSkipped)).toBeInTheDocument();

    fireEvent.click(checkbox(SCRIPT));
    fireEvent.click(checkbox(WORKFLOW));
    expect(status()).toHaveTextContent("Full plan: all 8 jobs run.");
    const row = document.querySelector('[data-strategy="dependency"]')!;
    expect(row).toHaveTextContent(/Skips/);
  });

  it("fails the judge, but not the per-job checks, when a required job skips by mistake", () => {
    render(<CiPlannerSimulator />);
    fireEvent.change(screen.getByRole("combobox", { name: CI_PLANNER_COPY.missingLabel }), {
      target: { value: "web-test" },
    });
    const judge = screen.getByText(CI_PLANNER_COPY.judgeLabel, { selector: "p" }).parentElement!;
    const noJudge = screen.getByText(CI_PLANNER_COPY.noJudgeLabel).parentElement!;
    expect(judge).toHaveTextContent(CI_PLANNER_COPY.failed);
    expect(judge).toHaveTextContent("Web app tests was required and skipped");
    expect(noJudge).toHaveTextContent(CI_PLANNER_COPY.passed);
  });

  it("recomputes the estimates from edited minutes, flags invalid input and resets", () => {
    render(<CiPlannerSimulator />);
    const full = () => document.querySelector('[data-strategy="full"]')!.children[2];
    expect(full()).toHaveTextContent("38");
    const web = screen.getByRole("spinbutton", { name: /Web app tests/ });
    fireEvent.change(web, { target: { value: "20" } });
    expect(full()).toHaveTextContent("50");
    fireEvent.change(web, { target: { value: "abc" } });
    expect(web).toHaveAttribute("aria-invalid", "true");
    expect(full()).toHaveTextContent("38");
    fireEvent.click(button(CI_COMPARISON_COPY.resetMinutes));
    expect(screen.getByRole("spinbutton", { name: /Web app tests/ })).toHaveValue(8);
  });

  it("restores the default change and clears the selection", () => {
    render(<CiPlannerSimulator />);
    fireEvent.click(button(CI_PLANNER_COPY.clearSelection));
    expect(checkbox(UTILS)).not.toBeChecked();
    expect(status()).toHaveTextContent("Impact plan: 1 of 8 jobs required, 7 skipped.");
    fireEvent.click(button(CI_PLANNER_COPY.resetSelection));
    expect(checkbox(UTILS)).toBeChecked();
    expect(within(requiredList()).getAllByRole("listitem")).toHaveLength(4);
  });

  it("moves between components with the arrow keys and opens details with Enter", () => {
    render(<CiPlannerSimulator />);
    const utils = screen.getByRole("button", { name: /Shared utilities/ });
    const ui = screen.getByRole("button", { name: /Shared UI/ });
    expect(utils).toHaveAttribute("tabindex", "0");
    expect(ui).toHaveAttribute("tabindex", "-1");
    utils.focus();
    fireEvent.keyDown(utils, { key: "ArrowRight" });
    expect(ui).toHaveFocus();
    expect(ui).toHaveAttribute("tabindex", "0");
    fireEvent.keyDown(ui, { key: "End" });
    expect(screen.getByRole("button", { name: /Unmapped files/ })).toHaveFocus();
    fireEvent.keyDown(document.activeElement!, { key: "Home" });
    expect(utils).toHaveFocus();

    fireEvent.click(ui);
    const panel = screen.getByRole("region", { name: "Shared UI" });
    expect(panel).toHaveTextContent("Depends on");
    expect(panel).toHaveTextContent("UI tests (Required)");
    fireEvent.keyDown(panel, { key: "Escape" });
    expect(screen.queryByRole("region", { name: "Shared UI" })).toBeNull();
    expect(ui).toHaveFocus();
  });

  it("shows each result at once under reduced motion, and stepping still works", () => {
    installMatchMedia(true);
    render(<CiPlannerSimulator />);
    fireEvent.click(checkbox(UTILS));
    fireEvent.click(checkbox(UTILS));
    expect(graph()).toHaveAttribute("data-playback", "idle");
    expect(graph()).toHaveAttribute("data-through", "2");
    expect(document.querySelector("[data-propagating]")).toBeNull();
    fireEvent.click(button(CI_PLANNER_COPY.stepBack));
    expect(graph()).toHaveAttribute("data-through", "1");
    fireEvent.click(button(CI_PLANNER_COPY.play));
    expect(graph()).toHaveAttribute("data-through", "2");
    expect(graph()).toHaveAttribute("data-playback", "idle");
    expect(frames.pending()).toBe(0);
  });

  it("shows the result at once when the visitor has paused motion", () => {
    setMotionPaused(true);
    render(<CiPlannerSimulator />);
    fireEvent.click(checkbox(DOCS));
    expect(graph()).toHaveAttribute("data-playback", "idle");
    expect(graph()).toHaveAttribute("data-through", "2");
    expect(status()).toHaveTextContent("Impact plan: 5 of 8 jobs required, 3 skipped.");
  });
});

describe("CiPlannerIsland", () => {
  it("keeps the static rendering until the visitor reaches it, then loads the simulator", async () => {
    render(
      <CiPlannerIsland loadFailed="failed">
        <a href="#static">Static view</a>
      </CiPlannerIsland>
    );
    const root = screen.getByText("Static view").closest("[data-simulator]")!;
    expect(root).toHaveAttribute("data-simulator", "static");
    fireEvent.focusIn(screen.getByText("Static view"));
    expect(await screen.findByRole("checkbox", { name: new RegExp(UTILS) })).toBeInTheDocument();
    expect(root).toHaveAttribute("data-simulator", "interactive");
    expect(screen.queryByText("Static view")).toBeNull();
  });
});
