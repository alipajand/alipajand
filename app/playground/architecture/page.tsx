import type { Metadata } from "next";

import { BreadcrumbJsonLd } from "components/BreadcrumbJsonLd/BreadcrumbJsonLd";
import {
  ARCHITECTURE_LAB_SLUG,
  ARCHITECTURE_META_DESCRIPTION,
  ARCHITECTURE_META_TITLE,
  ARCHITECTURE_TITLE,
} from "data/architectureLab/lab";
import { playgroundLabBreadcrumbs } from "data/breadcrumbs";
import { PLAYGROUND_LABS } from "data/playground";
import { CANONICAL_URL } from "data/site";
import { ArchitectureLab } from "features/playground/architecture/ArchitectureLab";
import { toBreadcrumbJsonLdItems } from "utils/breadcrumbs";
import { buildPlaygroundLabMetadata } from "utils/metadata";

const lab = PLAYGROUND_LABS.find((entry) => entry.slug === ARCHITECTURE_LAB_SLUG)!;

export const metadata: Metadata = buildPlaygroundLabMetadata(
  lab,
  ARCHITECTURE_META_TITLE,
  ARCHITECTURE_META_DESCRIPTION
);

export default function ArchitecturePage() {
  return (
    <>
      <BreadcrumbJsonLd
        items={toBreadcrumbJsonLdItems(
          playgroundLabBreadcrumbs(ARCHITECTURE_TITLE),
          `${CANONICAL_URL}${lab.href}`
        )}
      />
      <ArchitectureLab />
    </>
  );
}
