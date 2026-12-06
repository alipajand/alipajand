import {
  isApplePlatform,
  isSearchKey,
  isSearchShortcut,
  searchShortcutAria,
  searchShortcutLabel,
  type ShortcutEvent,
} from "utils/searchShortcut";

const press = (init: Partial<ShortcutEvent> = {}): ShortcutEvent => ({
  key: "k",
  metaKey: false,
  ctrlKey: false,
  altKey: false,
  shiftKey: false,
  defaultPrevented: false,
  target: document.body,
  ...init,
});

const element = (html: string): Element => {
  const host = document.createElement("div");
  host.innerHTML = html;
  return host.firstElementChild as Element;
};

describe("isApplePlatform", () => {
  it("should recognise macOS and iOS platform strings", () => {
    expect(isApplePlatform("MacIntel")).toBe(true);
    expect(isApplePlatform("iPhone")).toBe(true);
    expect(isApplePlatform("Win32")).toBe(false);
    expect(isApplePlatform("Linux x86_64")).toBe(false);
  });
});

describe("isSearchKey", () => {
  it("should take Cmd+K on Apple platforms and Ctrl+K elsewhere", () => {
    expect(isSearchKey(press({ metaKey: true }), true)).toBe(true);
    expect(isSearchKey(press({ ctrlKey: true }), true)).toBe(false);
    expect(isSearchKey(press({ ctrlKey: true }), false)).toBe(true);
    expect(isSearchKey(press({ metaKey: true }), false)).toBe(false);
  });

  it("should accept caps lock but no other modifier or key", () => {
    expect(isSearchKey(press({ metaKey: true, key: "K" }), true)).toBe(true);
    expect(isSearchKey(press({ metaKey: true, shiftKey: true }), true)).toBe(false);
    expect(isSearchKey(press({ metaKey: true, altKey: true }), true)).toBe(false);
    expect(isSearchKey(press({ metaKey: true, ctrlKey: true }), true)).toBe(false);
    expect(isSearchKey(press({ metaKey: true, key: "j" }), true)).toBe(false);
    expect(isSearchKey(press({ key: "k" }), true)).toBe(false);
  });

  it("should leave a key another handler already took", () => {
    expect(isSearchKey(press({ metaKey: true, defaultPrevented: true }), true)).toBe(false);
  });
});

describe("isSearchShortcut", () => {
  it("should not take the key from text the reader is typing", () => {
    for (const html of [
      "<input>",
      '<input type="search">',
      "<textarea></textarea>",
      "<select></select>",
    ]) {
      expect(isSearchShortcut(press({ metaKey: true, target: element(html) }), true)).toBe(false);
    }
  });

  it("should not take the key from editable content", () => {
    const editable = element('<div contenteditable="true"></div>') as HTMLElement;
    Object.defineProperty(editable, "isContentEditable", { value: true });
    expect(isSearchShortcut(press({ metaKey: true, target: editable }), true)).toBe(false);
  });

  it("should still open from controls that take no text", () => {
    for (const html of ['<input type="radio">', '<input type="checkbox">', "<button></button>"]) {
      expect(isSearchShortcut(press({ metaKey: true, target: element(html) }), true)).toBe(true);
    }
  });
});

describe("shortcut labels", () => {
  it("should name the shortcut for the platform", () => {
    expect(searchShortcutLabel(true)).toBe("⌘K");
    expect(searchShortcutLabel(false)).toBe("Ctrl K");
    expect(searchShortcutAria(true)).toBe("Meta+K");
    expect(searchShortcutAria(false)).toBe("Control+K");
  });
});
