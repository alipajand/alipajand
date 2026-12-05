import type { Metadata } from "next";

import { BreadcrumbJsonLd } from "components/BreadcrumbJsonLd/BreadcrumbJsonLd";
import { ResumeJsonLd } from "features/resume/ResumeJsonLd";
import { ResumePageContent } from "features/resume/ResumePageContent";
import { resumeBreadcrumbs } from "data/breadcrumbs";
import { RESUME_PATH } from "data/resume";
import { CANONICAL_URL } from "data/site";
import { toBreadcrumbJsonLdItems } from "utils/breadcrumbs";
import { buildResumeMetadata } from "utils/metadata";
import { buildResume } from "utils/resume";
import { formatFileSize, resumePdfSize } from "utils/resumeFile";

export const metadata: Metadata = buildResumeMetadata();

export default function ResumePage() {
  const resume = buildResume();
  const bytes = resumePdfSize();

  return (
    <>
      <BreadcrumbJsonLd
        items={toBreadcrumbJsonLdItems(resumeBreadcrumbs(), `${CANONICAL_URL}${RESUME_PATH}`)}
      />
      <ResumeJsonLd updated={resume.updated} />
      <ResumePageContent resume={resume} pdfSize={bytes === null ? null : formatFileSize(bytes)} />
    </>
  );
}
