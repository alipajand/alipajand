import type { Metadata } from "next";

import { BreadcrumbJsonLd } from "components/BreadcrumbJsonLd/BreadcrumbJsonLd";
import { playgroundLabBreadcrumbs } from "data/breadcrumbs";
import {
  DESIGN_SYSTEM_LAB_SLUG,
  DESIGN_SYSTEM_META_DESCRIPTION,
  DESIGN_SYSTEM_META_TITLE,
  DESIGN_SYSTEM_TITLE,
} from "data/designSystem/lab";
import { PLAYGROUND_LABS } from "data/playground";
import { CANONICAL_URL } from "data/site";
import { DesignSystemLab } from "features/playground/design-system/DesignSystemLab";
import { toBreadcrumbJsonLdItems } from "utils/breadcrumbs";
import { buildPlaygroundLabMetadata } from "utils/metadata";

const lab = PLAYGROUND_LABS.find((entry) => entry.slug === DESIGN_SYSTEM_LAB_SLUG)!;

export const metadata: Metadata = buildPlaygroundLabMetadata(
  lab,
  DESIGN_SYSTEM_META_TITLE,
  DESIGN_SYSTEM_META_DESCRIPTION
);

export default function DesignSystemPage() {
  return (
    <>
      <BreadcrumbJsonLd
        items={toBreadcrumbJsonLdItems(
          playgroundLabBreadcrumbs(DESIGN_SYSTEM_TITLE),
          `${CANONICAL_URL}${lab.href}`
        )}
      />
      <DesignSystemLab />
    </>
  );
}
