import { act, fireEvent, render, screen } from "@testing-library/react";

import { BackToTop } from "components/hairline/BackToTop/BackToTop";
import { BACK_TO_TOP_LABEL } from "data/pageChrome";
import { BACK_TO_TOP_GRACE_MS } from "utils/backToTop";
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
  Object.defineProperty(document.documentElement, "scrollHeight", {
    configurable: true,
    value: 8000,
  });
});

afterEach(() => {
  scrollPage(0);
  jest.useRealTimers();
});

const fakeTimers = () =>
  jest.useFakeTimers({ doNotFake: ["requestAnimationFrame", "cancelAnimationFrame"] });

const link = () => screen.getByRole("link", { name: BACK_TO_TOP_LABEL });
const dock = () => link().parentElement as HTMLElement;

describe("BackToTop", () => {
  it("should be a plain link to the top of the page", () => {
    renderWithMain();
    expect(link()).toHaveAttribute("href", "#top");
  });

  it("should stay out of the way while the reader scrolls down", () => {
    renderWithMain();
    for (const y of [0, 1200, 2400, 3600]) {
      scrollPage(y);
      expect(dock()).not.toHaveAttribute("data-visible");
    }
  });

  it("should come up when the reader heads back up and go when they read on", () => {
    renderWithMain();
    scrollPage(3600);
    scrollPage(3400);
    expect(dock()).toHaveAttribute("data-visible");
    scrollPage(3500);
    expect(dock()).not.toHaveAttribute("data-visible");
  });

  it("should step away once the reader stops scrolling for a moment", () => {
    fakeTimers();
    renderWithMain();
    scrollPage(3600);
    scrollPage(3400);
    act(() => jest.advanceTimersByTime(BACK_TO_TOP_GRACE_MS - 1));
    expect(dock()).toHaveAttribute("data-visible");
    act(() => jest.advanceTimersByTime(1));
    expect(dock()).not.toHaveAttribute("data-visible");
  });

  it("should stay in its band at the end of the page", () => {
    fakeTimers();
    renderWithMain();
    scrollPage(7200);
    expect(dock()).toHaveAttribute("data-visible");
    act(() => jest.advanceTimersByTime(BACK_TO_TOP_GRACE_MS * 2));
    expect(dock()).toHaveAttribute("data-visible");
  });

  it("should step away if the page has grown below the reader by the time scrolling stops", () => {
    fakeTimers();
    renderWithMain();
    scrollPage(7200);
    expect(dock()).toHaveAttribute("data-visible");
    Object.defineProperty(document.documentElement, "scrollHeight", {
      configurable: true,
      value: 9000,
    });
    act(() => jest.advanceTimersByTime(BACK_TO_TOP_GRACE_MS));
    expect(dock()).not.toHaveAttribute("data-visible");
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
