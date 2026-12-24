import { track } from "@vercel/analytics";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";

import { SearchTrigger } from "components/hairline/CommandPalette/SearchTrigger";
import { NAV_SEARCH_LABEL } from "data/nav";
import { SEARCH_LOAD_FAILED, SEARCH_GROUP_LABELS, searchEmptyTitle } from "data/search";
import { ANALYTICS_EVENTS, TRACKED_RESUME_PDF_PATH } from "utils/analytics";
import type { SearchEntry } from "utils/searchRank";
import { readRecentSearches } from "utils/searchRecent";

const push = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
jest.mock("@vercel/analytics", () => ({ track: jest.fn() }));

const INDEX: SearchEntry[] = [
  { group: "pages", title: "Home", href: "/" },
  { group: "pages", title: "Writing", href: "/writing", detail: "Notes" },
  { group: "case-studies", title: "LedgerGuard", href: "/portfolio/ledgerguard", detail: "SaaS" },
  { group: "writing", title: "Design systems that stick", href: "/writing/design-systems" },
  // A file, not a route. Kept out of "pages" so the starting list stays two options long.
  { group: "writing", title: "Resume PDF", href: TRACKED_RESUME_PDF_PATH },
];

const respond = (ok: boolean) =>
  jest.fn().mockResolvedValue({ ok, status: ok ? 200 : 503, json: async () => INDEX });

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    if (!this.hasAttribute("open")) return;
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
  Object.defineProperty(navigator, "platform", { configurable: true, value: "MacIntel" });
});

beforeEach(() => {
  push.mockClear();
  jest.mocked(track).mockClear();
  window.localStorage.clear();
  global.fetch = respond(true);
});

const openWithShortcut = async (target: Element = document.body) => {
  fireEvent.keyDown(target, { key: "k", metaKey: true });
  return screen.findByRole("combobox");
};

const options = () => screen.getAllByRole("option");

describe("CommandPalette without its index", () => {
  it("should explain that the index failed to load", async () => {
    global.fetch = respond(false);
    render(<SearchTrigger />);
    await openWithShortcut();
    expect(await screen.findByRole("status")).toHaveTextContent(SEARCH_LOAD_FAILED);
  });
});

describe("SearchTrigger", () => {
  it("should name the button and announce its shortcut", async () => {
    render(<SearchTrigger />);
    const button = await screen.findByRole("button", { name: NAV_SEARCH_LABEL });
    expect(button).toHaveAttribute("aria-haspopup", "dialog");
    expect(button).toHaveAttribute("aria-keyshortcuts", "Meta+K");
  });

  it("should open search from the button", async () => {
    render(<SearchTrigger />);
    fireEvent.click(screen.getByRole("button", { name: NAV_SEARCH_LABEL }));
    expect(await screen.findByRole("combobox")).toBeInTheDocument();
  });

  it("should open search with Cmd+K, but not while the reader types in a field", async () => {
    render(
      <>
        <input aria-label="Name" />
        <SearchTrigger />
      </>
    );
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Name" }), { key: "k", metaKey: true });
    await act(async () => {});
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    expect(await openWithShortcut()).toBeInTheDocument();
  });
});

describe("CommandPalette", () => {
  it("should start with every page and wire the combobox to the listbox", async () => {
    render(<SearchTrigger />);
    const input = await openWithShortcut();
    await waitFor(() => expect(options()).toHaveLength(2));
    const listbox = screen.getByRole("listbox");
    expect(input).toHaveAttribute("aria-controls", listbox.id);
    expect(input).toHaveAttribute("aria-expanded", "true");
    expect(input).toHaveAttribute("aria-activedescendant", options()[0].id);
    expect(
      within(listbox).getByRole("group", { name: SEARCH_GROUP_LABELS.pages })
    ).toBeInTheDocument();
  });

  it("should filter, highlight and announce matches", async () => {
    render(<SearchTrigger />);
    const input = await openWithShortcut();
    fireEvent.change(input, { target: { value: "ledger" } });
    await waitFor(() => expect(options()).toHaveLength(1));
    expect(options()[0]).toHaveTextContent("LedgerGuard");
    expect(options()[0].querySelector("mark")).toHaveTextContent("Ledger");
    expect(screen.getByRole("status")).toHaveTextContent("1 result");
  });

  it("should move the active option with the arrow keys and wrap", async () => {
    render(<SearchTrigger />);
    const input = await openWithShortcut();
    await waitFor(() => expect(options()).toHaveLength(2));
    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(options()[1]).toHaveAttribute("aria-selected", "true");
    expect(input).toHaveAttribute("aria-activedescendant", options()[1].id);
    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(options()[0]).toHaveAttribute("aria-selected", "true");
    fireEvent.keyDown(input, { key: "ArrowUp" });
    expect(options()[1]).toHaveAttribute("aria-selected", "true");
  });

  it("should open the active result with Enter and remember it", async () => {
    render(<SearchTrigger />);
    const input = await openWithShortcut();
    fireEvent.change(input, { target: { value: "design" } });
    await waitFor(() => expect(options()).toHaveLength(1));
    fireEvent.keyDown(input, { key: "Enter" });
    expect(push).toHaveBeenCalledWith("/writing/design-systems");
    expect(readRecentSearches()).toEqual(["/writing/design-systems"]);
    expect(document.querySelector("dialog")).not.toHaveAttribute("open");
  });

  it("should list recent destinations first when the query is empty", async () => {
    window.localStorage.setItem("search-recent", JSON.stringify(["/portfolio/ledgerguard"]));
    render(<SearchTrigger />);
    await openWithShortcut();
    const recent = await screen.findByRole("group", { name: SEARCH_GROUP_LABELS.recent });
    expect(within(recent).getByRole("option")).toHaveTextContent("LedgerGuard");
  });

  it("should open a result on click", async () => {
    render(<SearchTrigger />);
    await openWithShortcut();
    await waitFor(() => expect(options()).toHaveLength(2));
    fireEvent.click(options()[1]);
    expect(push).toHaveBeenCalledWith("/writing");
  });

  it("should count the resume PDF opened from a result, by click or with Enter", async () => {
    // jsdom reports the file navigation it does not perform.
    const navigation = jest.spyOn(console, "error").mockImplementation(() => {});
    render(<SearchTrigger />);

    fireEvent.change(await openWithShortcut(), { target: { value: "pdf" } });
    await waitFor(() => expect(options()).toHaveLength(1));
    fireEvent.click(options()[0]);
    const input = await openWithShortcut();
    fireEvent.change(input, { target: { value: "pdf" } });
    await waitFor(() => expect(options()).toHaveLength(1));
    fireEvent.keyDown(input, { key: "Enter" });

    expect(track).toHaveBeenCalledTimes(2);
    expect(track).toHaveBeenNthCalledWith(1, ANALYTICS_EVENTS.resumeDownloaded);
    expect(track).toHaveBeenNthCalledWith(2, ANALYTICS_EVENTS.resumeDownloaded);
    expect(push).not.toHaveBeenCalled();
    navigation.mockRestore();
  });

  it("should count nothing for a page opened from a result", async () => {
    render(<SearchTrigger />);
    await openWithShortcut();
    await waitFor(() => expect(options()).toHaveLength(2));
    fireEvent.click(options()[1]);

    expect(track).not.toHaveBeenCalled();
  });

  it("should say so when nothing matches", async () => {
    render(<SearchTrigger />);
    const input = await openWithShortcut();
    fireEvent.change(input, { target: { value: "kubernetes" } });
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(searchEmptyTitle("kubernetes"))
    );
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(input).toHaveAttribute("aria-expanded", "false");
    expect(input).not.toHaveAttribute("aria-activedescendant");
  });

  it("should close on the shortcut pressed inside the field", async () => {
    render(<SearchTrigger />);
    const input = await openWithShortcut();
    fireEvent.keyDown(input, { key: "k", metaKey: true });
    expect(input.closest("dialog")).not.toHaveAttribute("open");
  });
});
