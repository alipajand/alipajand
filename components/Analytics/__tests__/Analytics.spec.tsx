import { track } from "@vercel/analytics";
import { fireEvent, render } from "@testing-library/react";

import { Analytics } from "components/Analytics/Analytics";
import { RESUME_PDF_PATH } from "data/resume";
import { ANALYTICS_EVENTS } from "utils/analytics";

jest.mock("@vercel/analytics", () => ({ track: jest.fn() }));
jest.mock("@vercel/analytics/next", () => ({
  Analytics: () => <div data-testid="vercel-analytics" />,
}));

const download = (
  <a href={RESUME_PDF_PATH} onClick={(event) => event.preventDefault()}>
    Download
  </a>
);

const middleClick = (target: Element, button = 1) =>
  fireEvent(target, new MouseEvent("auxclick", { bubbles: true, cancelable: true, button }));

describe("Analytics", () => {
  beforeEach(() => {
    jest.mocked(track).mockClear();
  });

  afterEach(() => {
    delete window.va;
    delete window.vaq;
  });

  it("should load the Vercel Web Analytics script loader on demand", async () => {
    const { findByTestId, queryByTestId } = render(<Analytics />);

    expect(queryByTestId("vercel-analytics")).not.toBeInTheDocument();
    expect(await findByTestId("vercel-analytics")).toBeInTheDocument();
  });

  it("should count a click on a tracked link anywhere on the page", () => {
    const { getByText } = render(
      <>
        {download}
        <Analytics />
      </>
    );

    fireEvent.click(getByText("Download"));

    expect(track).toHaveBeenCalledWith(ANALYTICS_EVENTS.resumeDownloaded);
  });

  it("should count a middle click, which opens the link in a new tab", () => {
    const { getByText } = render(
      <>
        {download}
        <Analytics />
      </>
    );

    middleClick(getByText("Download"));

    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith(ANALYTICS_EVENTS.resumeDownloaded);
  });

  it("should not count a right click, which opens the context menu", () => {
    const { getByText } = render(
      <>
        {download}
        <Analytics />
      </>
    );

    middleClick(getByText("Download"), 2);

    expect(track).not.toHaveBeenCalled();
  });

  it("should keep an event sent before Vercel's component has loaded", () => {
    const { track: realTrack } =
      jest.requireActual<typeof import("@vercel/analytics")>("@vercel/analytics");
    const { queryByTestId } = render(<Analytics />);

    realTrack(ANALYTICS_EVENTS.contactSent);
    realTrack(ANALYTICS_EVENTS.contactFailed, { reason: "network" });

    expect(queryByTestId("vercel-analytics")).not.toBeInTheDocument();
    expect(window.vaq).toEqual([
      ["event", { name: ANALYTICS_EVENTS.contactSent }],
      ["event", { name: ANALYTICS_EVENTS.contactFailed, data: { reason: "network" } }],
    ]);
  });

  it("should stop listening once it is removed", () => {
    const { getByText, rerender } = render(
      <>
        {download}
        <Analytics />
      </>
    );
    rerender(download);

    fireEvent.click(getByText("Download"));
    middleClick(getByText("Download"));

    expect(track).not.toHaveBeenCalled();
  });
});
