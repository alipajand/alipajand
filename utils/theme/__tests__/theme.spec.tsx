import { act, render } from "@testing-library/react";

import {
  installManualFrames,
  installMatchMedia,
  type MediaControl,
} from "utils/motion/testEnvironment";
import {
  getResolvedTheme,
  resetThemeForTests,
  setThemePreference,
  THEME_SWITCHING_ATTRIBUTE,
  useResolvedTheme,
  useThemePreference,
} from "utils/theme/theme";
import {
  THEME_ATTRIBUTE,
  THEME_COLOR,
  THEME_PREFERENCE_ATTRIBUTE,
  THEME_SCRIPT,
  THEME_STORAGE_KEY,
} from "utils/theme/themeConfig";

const root = () => document.documentElement;

const runThemeScript = () => {
  // The same string app/layout.tsx inlines in <head>.
  new Function(THEME_SCRIPT)();
};

const Probe = () => {
  const preference = useThemePreference();
  const theme = useResolvedTheme();
  return <p data-testid="probe">{`${preference}:${theme}`}</p>;
};

let media: MediaControl;
let frames: ReturnType<typeof installManualFrames>;

beforeEach(() => {
  window.localStorage.clear();
  resetThemeForTests();
  root().removeAttribute(THEME_ATTRIBUTE);
  root().removeAttribute(THEME_PREFERENCE_ATTRIBUTE);
  root().removeAttribute(THEME_SWITCHING_ATTRIBUTE);
  document.head.innerHTML = '<meta name="theme-color" content="#000000" />';
  media = installMatchMedia(true);
  frames = installManualFrames();
});

describe("THEME_SCRIPT", () => {
  it("should follow the operating system when nothing is stored", () => {
    media.setMatches(false);
    runThemeScript();
    expect(root()).toHaveAttribute(THEME_ATTRIBUTE, "light");
    expect(root()).toHaveAttribute(THEME_PREFERENCE_ATTRIBUTE, "system");

    media.setMatches(true);
    runThemeScript();
    expect(root()).toHaveAttribute(THEME_ATTRIBUTE, "dark");
  });

  it("should apply a stored choice over the operating system", () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, "light");
    runThemeScript();
    expect(root()).toHaveAttribute(THEME_ATTRIBUTE, "light");
    expect(root()).toHaveAttribute(THEME_PREFERENCE_ATTRIBUTE, "light");
  });

  it("should ignore an unknown stored value and storage that throws", () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, "sepia");
    runThemeScript();
    expect(root()).toHaveAttribute(THEME_PREFERENCE_ATTRIBUTE, "system");

    const getItem = jest.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    media.setMatches(false);
    runThemeScript();
    expect(root()).toHaveAttribute(THEME_ATTRIBUTE, "light");
    getItem.mockRestore();
  });

  it("should fall back to the dark reference theme without matchMedia", () => {
    const matchMedia = window.matchMedia;
    Object.defineProperty(window, "matchMedia", { configurable: true, value: undefined });
    runThemeScript();
    expect(root()).toHaveAttribute(THEME_ATTRIBUTE, "dark");
    expect(getResolvedTheme()).toBe("dark");
    Object.defineProperty(window, "matchMedia", { configurable: true, value: matchMedia });
  });
});

describe("theme store", () => {
  it("should default to the system preference and report the resolved theme", () => {
    media.setMatches(false);
    const { getByTestId } = render(<Probe />);
    expect(getByTestId("probe")).toHaveTextContent("system:light");
    expect(root()).toHaveAttribute(THEME_ATTRIBUTE, "light");
    expect(document.querySelector('meta[name="theme-color"]')).toHaveAttribute(
      "content",
      THEME_COLOR.light
    );
  });

  it("should persist an explicit choice and forget it for system", () => {
    const { getByTestId } = render(<Probe />);
    act(() => setThemePreference("light"));
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
    expect(getByTestId("probe")).toHaveTextContent("light:light");
    expect(root()).toHaveAttribute(THEME_PREFERENCE_ATTRIBUTE, "light");

    act(() => setThemePreference("system"));
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
    expect(getByTestId("probe")).toHaveTextContent("system:dark");
  });

  it("should still switch the open page when storage throws", () => {
    const setItem = jest.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    render(<Probe />);
    act(() => setThemePreference("light"));
    expect(root()).toHaveAttribute(THEME_ATTRIBUTE, "light");
    setItem.mockRestore();
  });

  it("should follow an operating system change only while on system", () => {
    const { getByTestId } = render(<Probe />);
    act(() => media.setMatches(false));
    expect(getByTestId("probe")).toHaveTextContent("system:light");

    act(() => setThemePreference("dark"));
    act(() => media.setMatches(true));
    act(() => media.setMatches(false));
    expect(getByTestId("probe")).toHaveTextContent("dark:dark");
  });

  it("should pick up a choice made in another tab and on a back/forward restore", () => {
    const { getByTestId } = render(<Probe />);
    window.localStorage.setItem(THEME_STORAGE_KEY, "light");
    act(() => {
      window.dispatchEvent(new StorageEvent("storage", { key: THEME_STORAGE_KEY }));
    });
    expect(getByTestId("probe")).toHaveTextContent("light:light");

    window.localStorage.removeItem(THEME_STORAGE_KEY);
    act(() => {
      window.dispatchEvent(new StorageEvent("storage", { key: "unrelated" }));
    });
    expect(getByTestId("probe")).toHaveTextContent("light:light");

    const restored = new Event("pageshow") as PageTransitionEvent;
    Object.defineProperty(restored, "persisted", { value: true });
    act(() => {
      window.dispatchEvent(restored);
    });
    expect(getByTestId("probe")).toHaveTextContent("system:dark");
  });

  it("should suspend transitions for the frames that switch the theme", () => {
    render(<Probe />);
    frames.flush();
    frames.flush();
    act(() => setThemePreference("light"));
    expect(root()).toHaveAttribute(THEME_SWITCHING_ATTRIBUTE);
    frames.flush();
    expect(root()).toHaveAttribute(THEME_SWITCHING_ATTRIBUTE);
    frames.flush();
    expect(root()).not.toHaveAttribute(THEME_SWITCHING_ATTRIBUTE);

    act(() => setThemePreference("light"));
    expect(root()).not.toHaveAttribute(THEME_SWITCHING_ATTRIBUTE);
  });

  it("should remove its listeners once the last subscriber unmounts", () => {
    const remove = jest.spyOn(window, "removeEventListener");
    const { unmount } = render(<Probe />);
    unmount();
    expect(remove).toHaveBeenCalledWith("storage", expect.any(Function));
    expect(remove).toHaveBeenCalledWith("pageshow", expect.any(Function));
    remove.mockRestore();
  });
});
