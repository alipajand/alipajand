import type { Metadata } from "next";

import { BreadcrumbJsonLd } from "components/BreadcrumbJsonLd/BreadcrumbJsonLd";
import { ResumeFrPageContent } from "features/resume/ResumeFrPageContent";
import { resumeFrBreadcrumbs } from "data/breadcrumbs";
import { RESUME_FR_PATH } from "data/resumeFr";
import { CANONICAL_URL } from "data/site";
import { toBreadcrumbJsonLdItems } from "utils/breadcrumbs";
import { buildResumeFrMetadata } from "utils/metadata";
import { buildResumeFr } from "utils/resumeFr";

export const metadata: Metadata = buildResumeFrMetadata();

export default function ResumeFrPage() {
  return (
    <>
      <BreadcrumbJsonLd
        items={toBreadcrumbJsonLdItems(resumeFrBreadcrumbs(), `${CANONICAL_URL}${RESUME_FR_PATH}`)}
      />
      <ResumeFrPageContent resume={buildResumeFr()} />
    </>
  );
}
