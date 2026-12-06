import type { Metadata } from "next";

import { BreadcrumbJsonLd } from "components/BreadcrumbJsonLd/BreadcrumbJsonLd";
import { playgroundLabBreadcrumbs } from "data/breadcrumbs";
import {
  PERFORMANCE_LAB_SLUG,
  PERFORMANCE_META_DESCRIPTION,
  PERFORMANCE_META_TITLE,
  PERFORMANCE_TITLE,
} from "data/performanceLab/lab";
import { PLAYGROUND_LABS } from "data/playground";
import { CANONICAL_URL } from "data/site";
import { PerformanceLab } from "features/playground/performance/PerformanceLab";
import { toBreadcrumbJsonLdItems } from "utils/breadcrumbs";
import { buildPlaygroundLabMetadata } from "utils/metadata";

const lab = PLAYGROUND_LABS.find((entry) => entry.slug === PERFORMANCE_LAB_SLUG)!;

export const metadata: Metadata = buildPlaygroundLabMetadata(
  lab,
  PERFORMANCE_META_TITLE,
  PERFORMANCE_META_DESCRIPTION
);

export default function PerformancePage() {
  return (
    <>
      <BreadcrumbJsonLd
        items={toBreadcrumbJsonLdItems(
          playgroundLabBreadcrumbs(PERFORMANCE_TITLE),
          `${CANONICAL_URL}${lab.href}`
        )}
      />
      <PerformanceLab />
    </>
  );
}
