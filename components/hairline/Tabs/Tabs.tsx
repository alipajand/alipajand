"use client";

import { type KeyboardEvent, type ReactNode, useId, useRef, useState } from "react";

import styles from "components/hairline/Tabs/Tabs.module.css";

export interface TabItem<V extends string> {
  value: V;
  label: string;
  content: ReactNode;
}

export interface TabsProps<V extends string> {
  /** Names the tab list for screen readers. */
  label: string;
  items: readonly TabItem<V>[];
  /** Controlled selection. Pass `onChange` with it. */
  value?: V;
  defaultValue?: V;
  onChange?: (value: V) => void;
  /**
   * automatic: arrow keys select as they move, for panels that render instantly.
   * manual: arrow keys move focus and Enter or Space selects, for panels that are slow to show.
   */
  activation?: "automatic" | "manual";
  size?: "sm" | "md";
  className?: string;
}

/**
 * Tabs with a roving tabindex: Tab reaches only the selected tab, arrow keys move between tabs
 * (wrapping, and mirrored in right-to-left text), Home and End jump to the ends, and the next
 * Tab moves into the panel.
 */
export const Tabs = <V extends string>({
  label,
  items,
  value,
  defaultValue,
  onChange,
  activation = "automatic",
  size = "md",
  className,
}: TabsProps<V>) => {
  const id = useId();
  const [own, setOwn] = useState<V | undefined>(defaultValue);
  const selected = value ?? own ?? items[0]?.value;
  const [focused, setFocused] = useState<V | undefined>(undefined);
  const tabRefs = useRef(new Map<V, HTMLButtonElement>());

  const select = (next: V) => {
    if (value === undefined) setOwn(next);
    if (next !== selected) onChange?.(next);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const forward = rtl ? "ArrowLeft" : "ArrowRight";
    const backward = rtl ? "ArrowRight" : "ArrowLeft";
    let target: number | null = null;
    if (event.key === forward) target = (index + 1) % items.length;
    else if (event.key === backward) target = (index - 1 + items.length) % items.length;
    else if (event.key === "Home") target = 0;
    else if (event.key === "End") target = items.length - 1;
    if (target === null) return;
    event.preventDefault();
    const next = items[target].value;
    setFocused(next);
    tabRefs.current.get(next)?.focus();
    if (activation === "automatic") select(next);
  };

  const tabbable = focused ?? selected;

  return (
    <div
      className={[styles.tabs, size === "sm" ? styles.sm : "", className ?? ""]
        .filter(Boolean)
        .join(" ")}
    >
      <div
        role="tablist"
        aria-label={label}
        className={styles.list}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setFocused(undefined);
        }}
      >
        {items.map((item, index) => (
          <button
            key={item.value}
            ref={(node) => {
              if (node) tabRefs.current.set(item.value, node);
              else tabRefs.current.delete(item.value);
            }}
            type="button"
            role="tab"
            id={`${id}-tab-${index}`}
            className={styles.tab}
            aria-selected={item.value === selected}
            aria-controls={`${id}-panel-${index}`}
            tabIndex={item.value === tabbable ? 0 : -1}
            onClick={() => {
              setFocused(item.value);
              select(item.value);
            }}
            onKeyDown={(event) => onKeyDown(event, index)}
          >
            {item.label}
          </button>
        ))}
      </div>
      {items.map((item, index) => (
        <div
          key={item.value}
          role="tabpanel"
          id={`${id}-panel-${index}`}
          aria-labelledby={`${id}-tab-${index}`}
          className={styles.panel}
          tabIndex={0}
          hidden={item.value !== selected}
        >
          {item.content}
        </div>
      ))}
    </div>
  );
};
