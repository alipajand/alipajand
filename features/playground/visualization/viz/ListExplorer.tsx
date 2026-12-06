"use client";

import { type KeyboardEvent, useEffect, useRef } from "react";

import { listStep } from "features/playground/visualization/model/explore";
import styles from "features/playground/visualization/Visualization.module.css";

export interface ExplorerOption {
  key: string;
  text: string;
}

/**
 * A single-select listbox for exploring the nodes of a network drawn elsewhere. One tab stop;
 * arrows, Home and End move and select at once, so the drawing follows the focus.
 */
export const ListExplorer = ({
  label,
  options,
  active,
  onActive,
}: {
  label: string;
  options: readonly ExplorerOption[];
  active: string | null;
  onActive: (key: string) => void;
}) => {
  const items = useRef(new Map<string, HTMLLIElement>());
  const moved = useRef(false);
  const current = options.findIndex((option) => option.key === active);
  const focusable = current < 0 ? 0 : current;

  useEffect(() => {
    if (!moved.current || active === null) return;
    moved.current = false;
    items.current.get(active)?.focus();
  }, [active]);

  const onKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    const next = listStep(event.key, focusable, options.length);
    if (next === null) return;
    event.preventDefault();
    moved.current = true;
    onActive(options[next].key);
  };

  return (
    <ul role="listbox" aria-label={label} className={styles.tree} onKeyDown={onKeyDown}>
      {options.map((option, index) => (
        <li
          key={option.key}
          ref={(element) => {
            if (element) items.current.set(option.key, element);
            else items.current.delete(option.key);
          }}
          role="option"
          aria-selected={option.key === active}
          tabIndex={index === focusable ? 0 : -1}
          className={styles.treeItem}
          onClick={() => onActive(option.key)}
          onFocus={() => {
            if (option.key !== active) onActive(option.key);
          }}
        >
          {option.text}
        </li>
      ))}
    </ul>
  );
};
