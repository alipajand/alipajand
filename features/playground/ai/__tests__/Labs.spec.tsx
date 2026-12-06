import { act, fireEvent, render, screen, within } from "@testing-library/react";

import { LabAnnouncer } from "components/lab/LabAnnouncer";
import { BOUNDARIES_COPY, CONSEQUENCE_LABELS, DEFENSE_LABELS } from "data/aiLab/boundaries";
import { EVALUATION_COPY, POLICY_LABELS } from "data/aiLab/evaluation";
import { COMMON, VALIDATION_MESSAGES } from "data/aiLab/lab";
import { FAULT_LABELS, PIPELINE_COPY, RUN_STATUS_LABELS } from "data/aiLab/pipeline";
import { REVIEW_COPY, REVIEW_ERRORS } from "data/aiLab/review";
import {
  RECOVERY_LABELS,
  STREAM_COPY,
  STREAM_FAULT_LABELS,
  STREAM_STATUS_LABELS,
  STRUCTURED_COPY,
  STRUCTURED_SCENARIO_LABELS,
} from "data/aiLab/streaming";
import { TOOL_SCENARIOS, TOOLS_COPY } from "data/aiLab/tools";
import BoundariesLab from "features/playground/ai/boundaries/BoundariesLab";
import EvaluationLab from "features/playground/ai/evaluation/EvaluationLab";
import PipelineLab from "features/playground/ai/pipeline/PipelineLab";
import ReviewLab from "features/playground/ai/review/ReviewLab";
import StreamLab from "features/playground/ai/streaming/StreamLab";
import StructuredLab from "features/playground/ai/streaming/StructuredLab";
import ToolsLab from "features/playground/ai/tools/ToolsLab";

const advance = (ms: number) =>
  act(() => {
    jest.advanceTimersByTime(ms);
  });

const withAnnouncer = (lab: React.ReactNode) =>
  render(
    <>
      {lab}
      <LabAnnouncer />
    </>
  );

const announced = () => screen.getByRole("status").textContent ?? "";

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe("PipelineLab", () => {
  it("should retry a timed-out extraction and stop at the review queue", () => {
    withAnnouncer(<PipelineLab />);
    fireEvent.change(screen.getByLabelText(PIPELINE_COPY.fault), {
      target: { value: "timeout" },
    });
    expect(screen.getByText(RUN_STATUS_LABELS.idle)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: PIPELINE_COPY.run }));
    advance(20_000);
    expect(screen.getByText(RUN_STATUS_LABELS["awaiting-review"])).toBeInTheDocument();
    expect(screen.getAllByText(/attempt 2/i).length).toBeGreaterThan(0);
    advance(100);
    expect(announced()).toMatch(RUN_STATUS_LABELS["awaiting-review"]);
  });

  it("should let a person retry once automatic attempts run out, and cancel a run", () => {
    render(<PipelineLab />);
    fireEvent.change(screen.getByLabelText(PIPELINE_COPY.fault), { target: { value: "crash" } });
    fireEvent.click(screen.getByRole("button", { name: PIPELINE_COPY.run }));
    advance(20_000);
    expect(screen.getByText(RUN_STATUS_LABELS.failed)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: COMMON.retry }));
    advance(20_000);
    expect(screen.getByText(RUN_STATUS_LABELS["awaiting-review"])).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: PIPELINE_COPY.runAgain }));
    advance(500);
    fireEvent.click(screen.getByRole("button", { name: COMMON.cancel }));
    expect(screen.getByText(RUN_STATUS_LABELS.cancelled, { selector: "b" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: COMMON.reset }));
    expect(screen.getByText(RUN_STATUS_LABELS.idle)).toBeInTheDocument();
    expect(FAULT_LABELS.crash).toBeTruthy();
  });

  it("should switch documents", () => {
    render(<PipelineLab />);
    const select = screen.getByLabelText(PIPELINE_COPY.document) as HTMLSelectElement;
    fireEvent.change(select, { target: { value: select.options[1].value } });
    fireEvent.click(screen.getByRole("button", { name: PIPELINE_COPY.run }));
    advance(20_000);
    expect(screen.getByText(RUN_STATUS_LABELS["awaiting-review"])).toBeInTheDocument();
  });
});

describe("ReviewLab", () => {
  it("should refuse to save early, validate corrections, undo and save with provenance", () => {
    withAnnouncer(<ReviewLab />);
    const save = screen.getByRole("button", { name: REVIEW_COPY.commit });
    fireEvent.click(save);
    expect(screen.getByText(REVIEW_COPY.ledgerEmpty)).toBeInTheDocument();

    const confirms = screen.getAllByRole("button", { name: REVIEW_COPY.confirm });
    confirms.forEach((button) => fireEvent.click(button));

    const term = screen.getByLabelText(REVIEW_COPY.correctLabel("Contract term"));
    fireEvent.change(term, { target: { value: "twelve" } });
    fireEvent.submit(term.closest("form")!);
    expect(screen.getByText(VALIDATION_MESSAGES["not-a-number"])).toBeInTheDocument();
    fireEvent.change(term, { target: { value: "24" } });
    fireEvent.submit(term.closest("form")!);
    expect(screen.getByText(/Corrected: 24 months/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: REVIEW_COPY.undo }));
    expect(screen.queryByText(/Corrected: 24 months/)).toBeNull();
    advance(100);
    expect(announced()).toMatch(/Undid the last decision on Contract term/);

    fireEvent.change(term, { target: { value: "24" } });
    fireEvent.submit(term.closest("form")!);
    fireEvent.click(screen.getByRole("button", { name: REVIEW_COPY.notStated }));
    fireEvent.click(save);
    expect(screen.getByText(/Corrected by you; the extractor suggested 12/)).toBeInTheDocument();
    expect(screen.getByText(REVIEW_COPY.provenance["not-stated"])).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: REVIEW_COPY.confirm })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: REVIEW_COPY.reset }));
    expect(screen.getByText(REVIEW_COPY.ledgerEmpty)).toBeInTheDocument();
  });

  it("should say why saving is refused", () => {
    render(<ReviewLab />);
    fireEvent.click(screen.getByRole("button", { name: REVIEW_COPY.commit }));
    expect(screen.getByText(REVIEW_ERRORS.incomplete)).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: REVIEW_COPY.confirm })[0]);
    expect(screen.queryByText(REVIEW_ERRORS.incomplete)).toBeNull();
  });
});

describe("StreamLab", () => {
  it("should stop on cancel and drop parts that were already on the wire", () => {
    withAnnouncer(<StreamLab />);
    expect(screen.getByText(STREAM_STATUS_LABELS.done)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: STREAM_COPY.askAgain }));
    advance(1_200);
    expect(screen.getByText(STREAM_STATUS_LABELS.streaming)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: COMMON.cancel }));
    const stopped = screen.getByText(STREAM_COPY.stopped).previousElementSibling!.textContent;
    advance(5_000);
    expect(screen.getByText(STREAM_STATUS_LABELS.cancelled)).toBeInTheDocument();
    expect(screen.getByText(STREAM_COPY.stopped).previousElementSibling!.textContent).toBe(stopped);
    expect(announced()).toBe(STREAM_COPY.announceStopped);
  });

  it("should resume a dropped stream without repeating text", () => {
    withAnnouncer(<StreamLab />);
    fireEvent.change(screen.getByLabelText(STREAM_COPY.fault), { target: { value: "drop" } });
    fireEvent.click(screen.getByRole("button", { name: STREAM_COPY.ask }));
    advance(5_000);
    expect(screen.getByText(STREAM_STATUS_LABELS.error)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: COMMON.retry }));
    advance(10_000);
    expect(screen.getByText(STREAM_STATUS_LABELS.done)).toBeInTheDocument();
    advance(100);
    const answer = screen.getByText(/does not state a notice period/, {
      selector: "p[aria-busy]",
    }).textContent!;
    expect(answer.match(/does not state a notice period/g)).toHaveLength(1);
    expect(announced()).toMatch(/Answer finished, citing 2 sources\./);
    expect(RECOVERY_LABELS.resume).toBeTruthy();
    expect(STREAM_FAULT_LABELS.drop).toBeTruthy();
  });

  it("should start over when asked and announce only at the end", () => {
    withAnnouncer(<StreamLab />);
    fireEvent.click(screen.getByRole("radio", { name: "When finished" }));
    fireEvent.change(screen.getByLabelText(STREAM_COPY.recovery), {
      target: { value: "restart" },
    });
    fireEvent.change(screen.getByLabelText(STREAM_COPY.fault), { target: { value: "slow" } });
    fireEvent.click(screen.getByRole("button", { name: STREAM_COPY.ask }));
    advance(1_000);
    expect(screen.getByText(STREAM_STATUS_LABELS.waiting)).toBeInTheDocument();
    advance(4_000);
    advance(100);
    expect(announced()).toBe(STREAM_COPY.announceStart);
    fireEvent.click(screen.getByRole("button", { name: COMMON.cancel }));
    fireEvent.click(screen.getByRole("button", { name: COMMON.retry }));
    advance(15_000);
    expect(screen.getByText(STREAM_STATUS_LABELS.done)).toBeInTheDocument();
  });
});

describe("StructuredLab", () => {
  it("should reject invalid output and report a cut-off stream", () => {
    withAnnouncer(<StructuredLab />);
    const scenario = screen.getByLabelText(STRUCTURED_COPY.scenario);
    fireEvent.change(scenario, { target: { value: "invalid" } });
    fireEvent.click(screen.getByRole("button", { name: STRUCTURED_COPY.run }));
    advance(10_000);
    expect(screen.getByText(STRUCTURED_COPY.invalid)).toBeInTheDocument();
    advance(100);
    expect(announced()).toBe(STRUCTURED_COPY.announceRejected);

    fireEvent.change(scenario, { target: { value: "cut-off" } });
    fireEvent.click(screen.getByRole("button", { name: STRUCTURED_COPY.run }));
    advance(10_000);
    expect(screen.getByText(STRUCTURED_COPY.cutOff)).toBeInTheDocument();

    fireEvent.change(scenario, { target: { value: "valid" } });
    fireEvent.click(screen.getByRole("button", { name: STRUCTURED_COPY.run }));
    advance(300);
    fireEvent.click(screen.getByRole("button", { name: COMMON.cancel }));
    expect(screen.getByText(STRUCTURED_COPY.cancelled)).toBeInTheDocument();
    expect(STRUCTURED_SCENARIO_LABELS.valid).toBeTruthy();
  });
});

describe("ToolsLab", () => {
  const choose = (id: string) =>
    fireEvent.change(screen.getByLabelText(TOOLS_COPY.scenario), { target: { value: id } });

  it("should wait for approval before a write and queue it once approved", () => {
    withAnnouncer(<ToolsLab />);
    choose("approval");
    fireEvent.click(screen.getByRole("button", { name: TOOLS_COPY.run }));
    advance(5_000);
    expect(screen.getByText(TOOLS_COPY.approvalTitle)).toBeInTheDocument();
    expect(screen.getByText(TOOLS_COPY.outboxEmpty)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: TOOLS_COPY.approve }));
    advance(5_000);
    expect(screen.getByText(/To finance-lead about halden/)).toBeInTheDocument();
    expect(screen.queryByText(TOOLS_COPY.approvalTitle)).toBeNull();
  });

  it("should send nothing when the write is rejected or cancelled", () => {
    render(<ToolsLab />);
    choose("approval");
    fireEvent.click(screen.getByRole("button", { name: TOOLS_COPY.run }));
    advance(5_000);
    fireEvent.click(screen.getByRole("button", { name: TOOLS_COPY.reject }));
    advance(5_000);
    expect(screen.getByText(/Nothing was sent/)).toBeInTheDocument();
    expect(screen.getByText(TOOLS_COPY.outboxEmpty)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: TOOLS_COPY.runAgain }));
    advance(5_000);
    fireEvent.click(screen.getByRole("button", { name: COMMON.cancel }));
    expect(screen.queryByText(TOOLS_COPY.approvalTitle)).toBeNull();
    expect(screen.getByText(TOOLS_COPY.outboxEmpty)).toBeInTheDocument();
  });

  it("should run every scenario to an end state", () => {
    render(<ToolsLab />);
    for (const scenario of TOOL_SCENARIOS) {
      choose(scenario.id);
      fireEvent.click(screen.getByRole("button", { name: TOOLS_COPY.run }));
      advance(10_000);
      expect(screen.queryByRole("button", { name: TOOLS_COPY.approve }) !== null).toBe(
        scenario.id === "approval"
      );
      fireEvent.click(screen.getByRole("button", { name: COMMON.reset }));
    }
  });
});

describe("EvaluationLab", () => {
  it("should show what each review policy lets through", () => {
    withAnnouncer(<EvaluationLab />);
    expect(screen.getByText("48 of 48")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: POLICY_LABELS.none }));
    advance(100);
    expect(announced()).toBe(EVALUATION_COPY.announce(POLICY_LABELS.none, 0, 5));
  });
});

describe("BoundariesLab", () => {
  it("should let exactly one consequence through for each layer switched off", () => {
    withAnnouncer(<BoundariesLab />);
    expect(screen.getByText(BOUNDARIES_COPY.safe)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox", { name: DEFENSE_LABELS.authorization }));
    expect(
      within(screen.getByText(BOUNDARIES_COPY.happened).parentElement!).getByText(
        CONSEQUENCE_LABELS["sent-outside"]
      )
    ).toBeInTheDocument();
    advance(100);
    expect(announced()).toBe(BOUNDARIES_COPY.announce(1));

    fireEvent.click(screen.getByRole("switch", { name: BOUNDARIES_COPY.follows }));
    expect(screen.getByText(BOUNDARIES_COPY.safe)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: BOUNDARIES_COPY.allOff }));
    advance(100);
    expect(announced()).toBe(BOUNDARIES_COPY.announce(2));
    fireEvent.click(screen.getByRole("button", { name: BOUNDARIES_COPY.allOn }));
    expect(screen.getByText(BOUNDARIES_COPY.safe)).toBeInTheDocument();
  });
});
