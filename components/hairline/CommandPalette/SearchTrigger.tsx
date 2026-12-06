"use client";

import {
  type ComponentType,
  useEffect,
  useEffectEvent,
  useState,
  useSyncExternalStore,
} from "react";

import { NAV_SEARCH_LABEL } from "data/nav";
import {
  isApplePlatform,
  isSearchShortcut,
  searchShortcutAria,
  searchShortcutLabel,
} from "utils/searchShortcut";

interface PaletteProps {
  open: boolean;
  onClose: () => void;
}

const loadPalette = () => import("components/hairline/CommandPalette/CommandPalette");

const preload = () => {
  loadPalette()
    .then((module) => module.loadSearchIndex())
    .catch(() => {});
};

const noSubscription = () => () => {};
const readApple = () => isApplePlatform(navigator.platform);

interface SearchTriggerProps {
  className?: string;
  hintClassName?: string;
}

/**
 * The search button and its keyboard shortcut. The palette and its index are fetched the first
 * time the reader reaches for them, so pages that never search never download either.
 */
export const SearchTrigger = ({ className, hintClassName }: SearchTriggerProps) => {
  const [Palette, setPalette] = useState<ComponentType<PaletteProps> | null>(null);
  const [open, setOpen] = useState(false);
  const apple = useSyncExternalStore(noSubscription, readApple, () => null);

  const show = () => {
    setOpen(true);
    if (Palette) return;
    loadPalette().then(
      (module) => setPalette(() => module.CommandPalette),
      () => setOpen(false)
    );
  };

  const showOnShortcut = useEffectEvent(show);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isSearchShortcut(event, isApplePlatform(navigator.platform))) return;
      event.preventDefault();
      showOnShortcut();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <>
      <button
        type="button"
        className={className}
        aria-haspopup="dialog"
        aria-keyshortcuts={apple === null ? undefined : searchShortcutAria(apple)}
        onClick={show}
        onPointerEnter={preload}
        onFocus={preload}
      >
        {NAV_SEARCH_LABEL}
        {/* Rendered before the platform is known, at a fixed width, so the header never shifts. */}
        <kbd className={hintClassName} aria-hidden="true">
          {apple === null ? "\u00a0" : searchShortcutLabel(apple)}
        </kbd>
      </button>
      {Palette ? <Palette open={open} onClose={() => setOpen(false)} /> : null}
    </>
  );
};
