import { track } from "@vercel/analytics";
import { fireEvent, render } from "@testing-library/react";

import { Analytics } from "components/Analytics/Analytics";
import { RESUME_PDF_PATH } from "data/resume";
import { ANALYTICS_EVENTS } from "utils/analytics";

jest.mock("@vercel/analytics", () => ({ track: jest.fn() }));
jest.mock("@vercel/analytics/next", () => ({
  Analytics: () => <div data-testid="vercel-analytics" />,
}));

describe("Analytics", () => {
  beforeEach(() => {
    jest.mocked(track).mockClear();
  });

  it("should load the Vercel Web Analytics script loader on demand", async () => {
    const { findByTestId, queryByTestId } = render(<Analytics />);

    expect(queryByTestId("vercel-analytics")).not.toBeInTheDocument();
    expect(await findByTestId("vercel-analytics")).toBeInTheDocument();
  });

  it("should count a click on a tracked link anywhere on the page", () => {
    const { getByText } = render(
      <>
        <a href={RESUME_PDF_PATH} onClick={(event) => event.preventDefault()}>
          Download
        </a>
        <Analytics />
      </>
    );

    fireEvent.click(getByText("Download"));

    expect(track).toHaveBeenCalledWith(ANALYTICS_EVENTS.resumeDownloaded);
  });

  it("should stop listening once it is removed", () => {
    const { getByText, rerender } = render(
      <>
        <a href={RESUME_PDF_PATH} onClick={(event) => event.preventDefault()}>
          Download
        </a>
        <Analytics />
      </>
    );
    rerender(
      <a href={RESUME_PDF_PATH} onClick={(event) => event.preventDefault()}>
        Download
      </a>
    );

    fireEvent.click(getByText("Download"));

    expect(track).not.toHaveBeenCalled();
  });
});
