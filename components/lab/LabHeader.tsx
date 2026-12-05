import Link from "next/link";
import { Fragment, type ReactNode } from "react";

import styles from "components/lab/Lab.module.css";
import type { BreadcrumbNavItem } from "data/breadcrumbs";

interface LabHeaderProps {
  breadcrumbs: readonly BreadcrumbNavItem[];
  overline: string;
  title: string;
  lede: readonly string[];
  children?: ReactNode;
}

export const LabHeader = ({ breadcrumbs, overline, title, lede, children }: LabHeaderProps) => (
  <header>
    <nav className={styles.crumbs} aria-label="Breadcrumb">
      <ol>
        {breadcrumbs.map((item, index) => (
          <Fragment key={index}>
            {index > 0 ? <li aria-hidden="true">/</li> : null}
            <li>
              {item.href ? (
                <Link href={item.href}>{item.label}</Link>
              ) : (
                <span aria-current="page">{item.label}</span>
              )}
            </li>
          </Fragment>
        ))}
      </ol>
    </nav>
    <div className={styles.intro}>
      <p className={styles.overline}>{overline}</p>
      <h1 className={styles.title}>{title}</h1>
      <div className={styles.lede}>
        {lede.map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
      </div>
      {children}
    </div>
  </header>
);
