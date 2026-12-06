import { act, fireEvent, render, screen } from "@testing-library/react";

import { Experiment, LabNoScript } from "components/lab/Experiment";
import { LabHeader } from "components/lab/LabHeader";
import { LabLayout, LabSection } from "components/lab/LabLayout";
import { LabSectionNav } from "components/lab/LabSectionNav";
import { LazyIsland } from "components/lab/LazyIsland";

type ObserverCallback = (entries: Partial<IntersectionObserverEntry>[]) => void;

let observers: { callback: ObserverCallback; targets: Element[] }[] = [];

beforeEach(() => {
  observers = [];
  class Observer {
    targets: Element[] = [];
    constructor(callback: ObserverCallback) {
      observers.push({ callback, targets: this.targets });
    }
    observe(target: Element) {
      this.targets.push(target);
    }
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  }
  Object.assign(window, { IntersectionObserver: Observer });
});

describe("LabHeader", () => {
  it("should render breadcrumbs with the current page marked, a heading and the lede", () => {
    render(
      <LabHeader
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Lab" }]}
        overline="Playground"
        title="Lab"
        lede={["First.", "Second."]}
      />
    );
    const crumbs = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(crumbs).toHaveTextContent("Home/Lab");
    expect(screen.getByText("Lab", { selector: "[aria-current]" })).toHaveAttribute(
      "aria-current",
      "page"
    );
    expect(screen.getByRole("heading", { level: 1, name: "Lab" })).toBeInTheDocument();
    expect(screen.getByText("Second.")).toBeInTheDocument();
  });
});

describe("LabSectionNav", () => {
  const items = [
    { id: "one", label: "One", children: [{ id: "one-a", label: "One A" }] },
    { id: "two", label: "Two" },
  ];

  it("should render nested in-page links that work without script", () => {
    render(<LabSectionNav label="Sections" items={items} />);
    const nav = screen.getByRole("navigation", { name: "Sections" });
    expect(nav.querySelectorAll("a")).toHaveLength(3);
    expect(screen.getByRole("link", { name: "One A" })).toHaveAttribute("href", "#one-a");
  });

  it("should mark the deepest visible section as current", () => {
    render(
      <>
        <LabSectionNav label="Sections" items={items} />
        <section id="one" />
        <section id="one-a" />
        <section id="two" />
      </>
    );
    const [{ callback }] = observers;
    act(() =>
      callback([
        { isIntersecting: true, target: document.getElementById("one")! },
        { isIntersecting: true, target: document.getElementById("one-a")! },
      ])
    );
    expect(screen.getByRole("link", { name: "One A" })).toHaveAttribute("aria-current", "true");
    act(() =>
      callback([
        { isIntersecting: false, target: document.getElementById("one-a")! },
        { isIntersecting: false, target: document.getElementById("one")! },
        { isIntersecting: true, target: document.getElementById("two")! },
      ])
    );
    expect(screen.getByRole("link", { name: "Two" })).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("link", { name: "One A" })).not.toHaveAttribute("aria-current");
  });
});

describe("LabLayout and LabSection", () => {
  it("should put the navigation beside labelled sections", () => {
    render(
      <LabLayout nav={[{ id: "intro", label: "Intro" }]}>
        <LabSection id="intro" title="Intro" lede={["Why this exists."]}>
          <p>Body</p>
        </LabSection>
      </LabLayout>
    );
    expect(screen.getByRole("region", { name: "Intro" })).toHaveTextContent("Why this exists.");
    expect(screen.getByRole("navigation")).toBeInTheDocument();
  });
});

describe("Experiment", () => {
  it("should frame the output with a title, evidence label, controls and notes", () => {
    render(
      <Experiment
        id="demo"
        title="Demo"
        evidence="simulated"
        evidenceSource="a model"
        summary="What it shows."
        controls={<button type="button">Reset</button>}
        notes={["Because."]}
      >
        <p>Output</p>
      </Experiment>
    );
    expect(screen.getByRole("heading", { level: 3, name: "Demo" })).toBeInTheDocument();
    expect(screen.getByText(/Simulated/i)).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Demo: Controls" })).toContainElement(
      screen.getByRole("button", { name: "Reset" })
    );
    expect(screen.getByRole("group", { name: "Demo: Output" })).toHaveTextContent("Output");
    expect(
      screen.getByRole("heading", { level: 4, name: "Engineering notes" })
    ).toBeInTheDocument();
  });

  it("should leave out controls and notes it was not given", () => {
    render(
      <Experiment id="bare" title="Bare" evidence="illustrative" headingLevel={4}>
        <p>Output</p>
      </Experiment>
    );
    expect(screen.getByRole("heading", { level: 4, name: "Bare" })).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Bare: Controls" })).not.toBeInTheDocument();
    expect(screen.queryByText("Engineering notes")).not.toBeInTheDocument();
  });

  it("should render the no-script note as text", () => {
    render(<LabNoScript>Needs JavaScript.</LabNoScript>);
    expect(screen.getByText("Needs JavaScript.")).toBeInTheDocument();
  });
});

describe("LazyIsland", () => {
  const Interactive = ({ text }: { text: string }) => <p>{text}</p>;

  it("should keep the static rendering until the island is near the viewport", async () => {
    const load = jest.fn(() => Promise.resolve({ default: Interactive }));
    const { container } = render(
      <LazyIsland load={load} props={{ text: "Interactive" }} failedMessage="Failed">
        <p>Static</p>
      </LazyIsland>
    );
    const root = container.firstElementChild!;
    expect(root).toHaveAttribute("data-island", "static");
    expect(load).not.toHaveBeenCalled();
    await act(async () => {
      observers[0].callback([{ isIntersecting: true, target: root }]);
    });
    expect(load).toHaveBeenCalledTimes(1);
    expect(root).toHaveAttribute("data-island", "interactive");
    expect(screen.getByText("Interactive")).toBeInTheDocument();
  });

  it("should load on focus before the observer fires, and only once", async () => {
    const load = jest.fn(() => Promise.resolve({ default: Interactive }));
    render(
      <LazyIsland load={load} props={{ text: "Loaded" }} failedMessage="Failed">
        <button type="button">Static control</button>
      </LazyIsland>
    );
    await act(async () => {
      fireEvent.focusIn(screen.getByRole("button", { name: "Static control" }));
      fireEvent.pointerEnter(screen.getByRole("button", { name: "Static control" }));
    });
    expect(load).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Loaded")).toBeInTheDocument();
  });

  it("should keep the static rendering with a note when the chunk fails", async () => {
    const load = jest.fn(() => Promise.reject(new Error("offline")));
    const { container } = render(
      <LazyIsland load={load} failedMessage="Could not load." noteClassName="note">
        <p>Static</p>
      </LazyIsland>
    );
    await act(async () => {
      fireEvent.pointerEnter(container.firstElementChild!);
    });
    expect(container.firstElementChild).toHaveAttribute("data-island", "failed");
    expect(screen.getByRole("note")).toHaveTextContent("Could not load.");
    expect(screen.getByText("Static")).toBeInTheDocument();
  });

  it("should bring back the static rendering with a note when the island throws", async () => {
    const error = jest.spyOn(console, "error").mockImplementation(() => {});
    const Broken = (): never => {
      throw new Error("render failed");
    };
    const load = jest.fn(() => Promise.resolve({ default: Broken }));
    const { container } = render(
      <LazyIsland load={load} failedMessage="Could not load." noteClassName="note">
        <p>Static</p>
      </LazyIsland>
    );
    await act(async () => {
      fireEvent.pointerEnter(container.firstElementChild!);
    });
    expect(container.firstElementChild).toHaveAttribute("data-island", "failed");
    expect(screen.getByRole("note")).toHaveTextContent("Could not load.");
    expect(screen.getByText("Static")).toBeInTheDocument();
    error.mockRestore();
  });

  it("should keep focus on the matching control when the interactive version replaces it", async () => {
    const Controls = () => (
      <>
        <button type="button">Play</button>
        <button type="button" id="speed">
          Speed, interactive
        </button>
        <button type="button">Reset, interactive</button>
      </>
    );
    const load = jest.fn(() => Promise.resolve({ default: Controls }));
    render(
      <LazyIsland load={load} failedMessage="Failed">
        <button type="button">Play</button>
        <button type="button" id="speed">
          Speed
        </button>
        <button type="button">Reset</button>
      </LazyIsland>
    );
    const speed = screen.getByRole("button", { name: "Speed" });
    speed.focus();
    await act(async () => {
      fireEvent.focusIn(speed);
    });
    expect(screen.getByRole("button", { name: "Speed, interactive" })).toHaveFocus();
  });

  it("should fall back to the same tab position when the focused control has no id", async () => {
    const Controls = () => (
      <>
        <a href="#first">First, interactive</a>
        <input aria-label="Filter, interactive" />
      </>
    );
    const load = jest.fn(() => Promise.resolve({ default: Controls }));
    render(
      <LazyIsland load={load} failedMessage="Failed">
        <a href="#first">First</a>
        <input aria-label="Filter" />
      </LazyIsland>
    );
    const filter = screen.getByRole("textbox", { name: "Filter" });
    filter.focus();
    await act(async () => {
      fireEvent.focusIn(filter);
    });
    expect(screen.getByRole("textbox", { name: "Filter, interactive" })).toHaveFocus();
  });

  it("should load at once where IntersectionObserver is missing", async () => {
    Object.assign(window, { IntersectionObserver: undefined });
    const load = jest.fn(() => Promise.resolve({ default: Interactive }));
    await act(async () => {
      render(
        <LazyIsland load={load} props={{ text: "Now" }} failedMessage="Failed">
          <p>Static</p>
        </LazyIsland>
      );
    });
    expect(screen.getByText("Now")).toBeInTheDocument();
  });
});
