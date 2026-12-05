"use client";

import { useEffect, useRef, useState } from "react";

import styles from "components/lab/Lab.module.css";

export interface LabNavItem {
  id: string;
  label: string;
  children?: readonly LabNavItem[];
}

interface LabSectionNavProps {
  label: string;
  items: readonly LabNavItem[];
}

const flatten = (items: readonly LabNavItem[]): string[] =>
  items.flatMap((item) => [item.id, ...flatten(item.children ?? [])]);

/**
 * In-page navigation for a lab. The links work without JavaScript; with it, the link for the
 * section in the upper part of the viewport is marked aria-current="true" and kept in view
 * inside the sidebar.
 */
export const LabSectionNav = ({ label, items }: LabSectionNavProps) => {
  const [current, setCurrent] = useState<string | null>(null);
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    if (typeof IntersectionObserver !== "function") return;
    const ids = flatten(items);
    const targets = ids
      .map((id) => document.getElementById(id))
      .filter((element): element is HTMLElement => element !== null);
    const visible = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target.id);
          else visible.delete(entry.target.id);
        }
        const deepest = [...ids].reverse().find((id) => visible.has(id));
        if (deepest) setCurrent(deepest);
      },
      { rootMargin: "0px 0px -70% 0px" }
    );
    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, [items]);

  useEffect(() => {
    if (!current) return;
    const link = listRef.current?.querySelector<HTMLElement>(`a[href="#${CSS.escape(current)}"]`);
    if (!link || link.offsetParent === null) return;
    const list = link.closest("nav");
    if (!list || list.scrollHeight <= list.clientHeight) return;
    const box = link.getBoundingClientRect();
    const frame = list.getBoundingClientRect();
    if (box.top < frame.top || box.bottom > frame.bottom) {
      list.scrollTop += box.top - frame.top - frame.height / 3;
    }
  }, [current]);

  const renderItems = (list: readonly LabNavItem[]) =>
    list.map((item) => (
      <li key={item.id}>
        <a href={`#${item.id}`} aria-current={item.id === current ? "true" : undefined}>
          {item.label}
        </a>
        {item.children?.length ? <ol>{renderItems(item.children)}</ol> : null}
      </li>
    ));

  return (
    <nav className={styles.nav} aria-labelledby="lab-nav-label">
      <p id="lab-nav-label" className={styles.navLabel}>
        {label}
      </p>
      <ol ref={listRef} className={styles.navList}>
        {renderItems(items)}
      </ol>
    </nav>
  );
};
