import { track } from "@vercel/analytics";
import { act, fireEvent, render } from "@testing-library/react";

import { Analytics } from "components/Analytics/Analytics";
import { RESUME_PDF_PATH } from "data/resume";
import { ANALYTICS_EVENTS } from "utils/analytics";

jest.mock("@vercel/analytics", () => ({ track: jest.fn() }));
jest.mock("@vercel/analytics/next", () => {
  throw new Error("Loading chunk failed");
});

describe("Analytics when Vercel's component fails to load", () => {
  const unhandled = jest.fn();

  beforeEach(() => {
    process.on("unhandledRejection", unhandled);
  });

  afterEach(() => {
    process.off("unhandledRejection", unhandled);
    delete window.va;
    delete window.vaq;
  });

  it("should render nothing, report no error and keep counting clicks", async () => {
    const { container, getByText } = render(
      <>
        <a href={RESUME_PDF_PATH} onClick={(event) => event.preventDefault()}>
          Download
        </a>
        <Analytics />
      </>
    );
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));

    fireEvent.click(getByText("Download"));

    expect(unhandled).not.toHaveBeenCalled();
    expect(container.children).toHaveLength(1);
    expect(track).toHaveBeenCalledWith(ANALYTICS_EVENTS.resumeDownloaded);
  });
});
