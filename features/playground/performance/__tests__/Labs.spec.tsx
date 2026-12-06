import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";

import { formatCount } from "data/performanceLab/lab";
import { VITALS_COPY } from "data/performanceLab/method";
import { RESULTS_COPY } from "data/performanceLab/results";
import { SEARCH_COPY, SEARCH_STRATEGY_LABELS } from "data/performanceLab/search";
import { STREAMING_COPY, STREAMING_INPUTS } from "data/performanceLab/streaming";
import {
  addResult,
  clearResults,
  useLabRun,
  useResults,
} from "features/playground/performance/measure/runs";
import VitalsLab from "features/playground/performance/method/VitalsLab";
import { createRecords } from "features/playground/performance/model/dataset";
import { searchRecords } from "features/playground/performance/model/search";
import ResultsLab from "features/playground/performance/results/ResultsLab";
import { createSearchWorker } from "features/playground/performance/search/createWorker";
import type {
  WorkerRequest,
  WorkerResponse,
} from "features/playground/performance/search/protocol";
import SearchLab from "features/playground/performance/search/SearchLab";
import StreamingLab from "features/playground/performance/streaming/StreamingLab";

jest.mock("features/playground/performance/search/createWorker", () => ({
  createSearchWorker: jest.fn(),
}));

jest.mock("features/playground/performance/measure/environment", () => ({
  ...jest.requireActual("features/playground/performance/measure/environment"),
  supportsWorkers: () => true,
}));

class FakeWorker {
  onmessage: ((event: MessageEvent<WorkerResponse>) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  posted: WorkerRequest[] = [];
  terminated = false;
  postMessage(message: WorkerRequest) {
    this.posted.push(message);
  }
  terminate() {
    this.terminated = true;
  }
  reply(message: WorkerResponse) {
    act(() => this.onmessage?.({ data: message } as MessageEvent<WorkerResponse>));
  }
  fail() {
    act(() => this.onerror?.(new ErrorEvent("error")));
  }
  searches() {
    return this.posted.filter(
      (message): message is Extract<WorkerRequest, { type: "search" }> => message.type === "search"
    );
  }
}

const result = (query: string, total: number) => ({ query, total, rows: [] });

const readBlob = (blob: Blob) =>
  new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.readAsText(blob);
  });

afterEach(() => {
  act(() => clearResults());
  jest.useRealTimers();
});

describe("useLabRun", () => {
  it("lets one experiment run at a time and frees the lock when its owner unmounts", () => {
    const first = renderHook(() => useLabRun());
    const second = renderHook(() => useLabRun());
    let signal: AbortSignal | null = null;
    act(() => {
      signal = first.result.current.start();
    });
    expect(first.result.current.running).toBe(true);
    expect(second.result.current.blocked).toBe(true);
    expect(second.result.current.start()).toBeNull();
    first.unmount();
    expect(signal!.aborted).toBe(true);
    expect(second.result.current.blocked).toBe(false);
  });

  it("stops the run when the tab is hidden", () => {
    const run = renderHook(() => useLabRun());
    let signal: AbortSignal | null = null;
    act(() => {
      signal = run.result.current.start();
    });
    const visibility = jest.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(signal!.aborted).toBe(true);
    expect(signal!.reason).toBe("hidden");
    visibility.mockRestore();
    act(() => run.result.current.finish());
    run.unmount();
  });
});

describe("VitalsLab", () => {
  it("says which entry types this browser does not report instead of showing zeros", () => {
    render(<VitalsLab />);
    for (const type of ["largest-contentful-paint", "layout-shift", "event", "longtask"]) {
      expect(screen.getByText(VITALS_COPY.unsupported(type))).toBeInTheDocument();
    }
  });
});

describe("ResultsLab", () => {
  it("lists results, exports them and clears them", async () => {
    const createObjectURL = jest.fn((_blob: Blob) => "blob:results");
    Object.assign(URL, { createObjectURL, revokeObjectURL: jest.fn() });
    const click = jest.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    render(<ResultsLab />);
    expect(screen.getByText(RESULTS_COPY.empty)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: RESULTS_COPY.downloadCsv })).toHaveAttribute(
      "aria-disabled",
      "true"
    );

    act(() => {
      addResult({
        experiment: "Lists",
        label: "Window, 1,000 rows",
        metric: "Render",
        unit: "ms",
        warmUp: 1,
        samples: [4, 5, 6],
        summary: { count: 3, median: 5, p95: 6, min: 4, max: 6, mean: 5 },
      });
    });
    expect(screen.getByRole("rowheader", { name: "Window, 1,000 rows" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: RESULTS_COPY.downloadCsv }));
    expect(click).toHaveBeenCalledTimes(1);
    const csv = await readBlob(createObjectURL.mock.calls[0][0]);
    expect(csv.split("\r\n")[1]).toMatch(/^Lists,"Window, 1,000 rows",Render,ms,3,1,5,6,4,6,/);

    fireEvent.click(screen.getByRole("button", { name: RESULTS_COPY.clear }));
    expect(screen.getByText(RESULTS_COPY.empty)).toBeInTheDocument();
    click.mockRestore();
  });
});

describe("SearchLab", () => {
  const searchbox = () => screen.getByRole("searchbox", { name: SEARCH_COPY.input });

  it("filters in the keystroke's own render with the immediate strategy", () => {
    jest.useFakeTimers();
    render(<SearchLab />);
    fireEvent.change(searchbox(), { target: { value: "overdue" } });
    const expected = searchRecords(createRecords(10_000), "overdue", "words");
    expect(
      screen.getByText(SEARCH_COPY.results(formatCount(expected.total), "overdue"))
    ).toBeInTheDocument();
  });

  it("keeps one query waiting for the worker and drops answers to stale queries", () => {
    jest.useFakeTimers();
    const worker = new FakeWorker();
    jest.mocked(createSearchWorker).mockReturnValue(worker as unknown as Worker);
    const { unmount } = render(<SearchLab />);
    fireEvent.click(screen.getByRole("radio", { name: new RegExp(SEARCH_STRATEGY_LABELS.worker) }));
    expect(worker.posted[0]).toMatchObject({ type: "load", count: 10_000 });
    expect(screen.getByText(SEARCH_COPY.workerLoading)).toBeInTheDocument();

    fireEvent.change(searchbox(), { target: { value: "o" } });
    fireEvent.change(searchbox(), { target: { value: "ov" } });
    expect(worker.searches()).toHaveLength(0);

    worker.reply({ type: "loaded", count: 10_000 });
    expect(worker.searches().map((message) => message.query)).toEqual(["ov"]);

    fireEvent.change(searchbox(), { target: { value: "ove" } });
    fireEvent.change(searchbox(), { target: { value: "over" } });
    expect(worker.searches()).toHaveLength(1);

    const [stale] = worker.searches();
    worker.reply({ type: "result", id: stale.id, result: result("ov", 900), searchMs: 30 });
    expect(screen.queryByText(SEARCH_COPY.results("900", "ov"))).not.toBeInTheDocument();
    expect(worker.searches().map((message) => message.query)).toEqual(["ov", "over"]);

    const latest = worker.searches()[1];
    worker.reply({ type: "result", id: latest.id, result: result("over", 120), searchMs: 30 });
    expect(screen.getByText(SEARCH_COPY.results("120", "over"))).toBeInTheDocument();

    unmount();
    expect(worker.terminated).toBe(true);
  });

  it("says so when the worker fails instead of waiting on it", () => {
    const worker = new FakeWorker();
    jest.mocked(createSearchWorker).mockReturnValue(worker as unknown as Worker);
    render(<SearchLab />);
    fireEvent.click(screen.getByRole("radio", { name: new RegExp(SEARCH_STRATEGY_LABELS.worker) }));
    expect(screen.getByText(SEARCH_COPY.workerLoading)).toBeInTheDocument();

    worker.fail();
    expect(screen.getByRole("alert")).toHaveTextContent(SEARCH_COPY.workerFailed);
    expect(screen.queryByText(SEARCH_COPY.workerLoading)).not.toBeInTheDocument();
  });
});

describe("StreamingLab", () => {
  it("updates the model as the inputs move and refuses runs past the size limit", () => {
    render(<StreamingLab />);
    expect(screen.getByText("400.5×")).toBeInTheDocument();
    fireEvent.change(screen.getByRole("slider", { name: STREAMING_INPUTS.chunks.label }), {
      target: { value: "10" },
    });
    expect(screen.getByText("5.5×")).toBeInTheDocument();
    fireEvent.change(screen.getByRole("slider", { name: STREAMING_INPUTS.chunks.label }), {
      target: { value: "2000" },
    });
    fireEvent.change(screen.getByRole("slider", { name: STREAMING_INPUTS.bytesPerChunk.label }), {
      target: { value: "256" },
    });
    expect(screen.getByRole("button", { name: STREAMING_COPY.run })).toHaveAttribute(
      "aria-disabled",
      "true"
    );
    expect(screen.getByText(/so the lab won't serialize it/)).toBeInTheDocument();
  });
});

describe("useResults", () => {
  it("starts empty on every visit", () => {
    const { result } = renderHook(() => useResults());
    expect(result.current).toEqual([]);
  });
});
