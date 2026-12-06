import { act, fireEvent, render, screen } from "@testing-library/react";

import { BackToTop } from "components/hairline/BackToTop/BackToTop";
import { BACK_TO_TOP_LABEL } from "data/pageChrome";
import { installManualFrames, installMatchMedia } from "utils/motion/testEnvironment";

const scrollTo = jest.fn();
let frames: ReturnType<typeof installManualFrames>;

const scrollPage = (y: number) =>
  act(() => {
    Object.defineProperty(window, "scrollY", { configurable: true, value: y });
    window.dispatchEvent(new Event("scroll"));
    frames.flush();
  });

const renderWithMain = () =>
  render(
    <>
      <main id="main-content" tabIndex={-1} />
      <BackToTop />
    </>
  );

beforeEach(() => {
  frames = installManualFrames();
  installMatchMedia(false);
  scrollTo.mockClear();
  window.scrollTo = scrollTo;
  Object.defineProperty(window, "innerHeight", { configurable: true, value: 800 });
});

afterEach(() => scrollPage(0));

const link = () => screen.getByRole("link", { name: BACK_TO_TOP_LABEL });

describe("BackToTop", () => {
  it("should be a plain link to the top of the page", () => {
    renderWithMain();
    expect(link()).toHaveAttribute("href", "#top");
  });

  it("should show only once the reader is a screen down", () => {
    renderWithMain();
    const dock = link().parentElement as HTMLElement;
    scrollPage(0);
    expect(dock).not.toHaveAttribute("data-visible");
    scrollPage(1200);
    expect(dock).toHaveAttribute("data-visible");
    scrollPage(300);
    expect(dock).not.toHaveAttribute("data-visible");
  });

  it("should scroll smoothly to the top and move focus to the main landmark", () => {
    renderWithMain();
    const notPrevented = fireEvent.click(link());
    expect(notPrevented).toBe(false);
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, left: 0, behavior: "smooth" });
    expect(document.getElementById("main-content")).toHaveFocus();
  });

  it("should jump without animation under reduced motion", () => {
    installMatchMedia(true);
    renderWithMain();
    fireEvent.click(link());
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, left: 0, behavior: "instant" });
  });

  it("should fall back to the link when the page has no main landmark", () => {
    render(<BackToTop />);
    expect(fireEvent.click(link())).toBe(true);
    expect(scrollTo).not.toHaveBeenCalled();
  });
});
