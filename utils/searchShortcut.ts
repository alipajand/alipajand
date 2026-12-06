export type ShortcutEvent = Pick<
  KeyboardEvent,
  "key" | "metaKey" | "ctrlKey" | "altKey" | "shiftKey" | "defaultPrevented" | "target"
>;

export const isApplePlatform = (platform: string): boolean =>
  /mac|iphone|ipad|ipod/i.test(platform);

export const searchShortcutLabel = (apple: boolean): string => (apple ? "⌘K" : "Ctrl K");

export const searchShortcutAria = (apple: boolean): string => (apple ? "Meta+K" : "Control+K");

const TEXT_ENTRY =
  "textarea, select, input:not([type=checkbox], [type=radio], [type=button], [type=submit], [type=reset], [type=range], [type=color], [type=file], [type=image])";

/** Fields where the key belongs to whatever the reader is typing into. */
export const isTextEntry = (target: EventTarget | null): boolean => {
  if (typeof Element === "undefined" || !(target instanceof Element)) return false;
  if (target instanceof HTMLElement && target.isContentEditable) return true;
  return target.matches(TEXT_ENTRY);
};

/** Cmd+K on Apple platforms, Ctrl+K elsewhere, with no other modifier. */
export const isSearchKey = (event: ShortcutEvent, apple: boolean): boolean =>
  !event.defaultPrevented &&
  !event.altKey &&
  !event.shiftKey &&
  event.key.toLowerCase() === "k" &&
  (apple ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey);

/** The shortcut that opens search, unless the reader is typing in a field of the page. */
export const isSearchShortcut = (event: ShortcutEvent, apple: boolean): boolean =>
  isSearchKey(event, apple) && !isTextEntry(event.target);
