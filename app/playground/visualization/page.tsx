import type { Metadata } from "next";

import { BreadcrumbJsonLd } from "components/BreadcrumbJsonLd/BreadcrumbJsonLd";
import { playgroundLabBreadcrumbs } from "data/breadcrumbs";
import { PLAYGROUND_LABS } from "data/playground";
import { CANONICAL_URL } from "data/site";
import {
  VISUALIZATION_LAB_SLUG,
  VISUALIZATION_META_DESCRIPTION,
  VISUALIZATION_META_TITLE,
  VISUALIZATION_TITLE,
} from "data/visualizationLab/lab";
import { VisualizationLab } from "features/playground/visualization/VisualizationLab";
import { toBreadcrumbJsonLdItems } from "utils/breadcrumbs";
import { buildPlaygroundLabMetadata } from "utils/metadata";

const lab = PLAYGROUND_LABS.find((entry) => entry.slug === VISUALIZATION_LAB_SLUG)!;

export const metadata: Metadata = buildPlaygroundLabMetadata(
  lab,
  VISUALIZATION_META_TITLE,
  VISUALIZATION_META_DESCRIPTION
);

export default function VisualizationPage() {
  return (
    <>
      <BreadcrumbJsonLd
        items={toBreadcrumbJsonLdItems(
          playgroundLabBreadcrumbs(VISUALIZATION_TITLE),
          `${CANONICAL_URL}${lab.href}`
        )}
      />
      <VisualizationLab />
    </>
  );
}
