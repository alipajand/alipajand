import type { Metadata } from "next";

import { BreadcrumbJsonLd } from "components/BreadcrumbJsonLd/BreadcrumbJsonLd";
import { QualityPageContent } from "features/quality/QualityPageContent";
import { engineeringQualityBreadcrumbs } from "data/breadcrumbs";
import { QUALITY_PATH } from "data/quality";
import { CANONICAL_URL } from "data/site";
import { toBreadcrumbJsonLdItems } from "utils/breadcrumbs";
import { buildEngineeringQualityMetadata } from "utils/metadata";

export const metadata: Metadata = buildEngineeringQualityMetadata();

export default function EngineeringQualityPage() {
  return (
    <>
      <BreadcrumbJsonLd
        items={toBreadcrumbJsonLdItems(
          engineeringQualityBreadcrumbs(),
          `${CANONICAL_URL}${QUALITY_PATH}`
        )}
      />
      <QualityPageContent />
    </>
  );
}
