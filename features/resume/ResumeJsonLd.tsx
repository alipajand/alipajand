import { RESUME_META_DESCRIPTION, RESUME_META_TITLE, RESUME_PATH } from "data/resume";
import { CANONICAL_URL, WEBSITE_SCHEMA_ID } from "data/site";
import { serializeJsonLd } from "utils/jsonLd";
import { personSchema } from "utils/personSchema";

export const resumeJsonLd = (updated: string) => {
  const url = `${CANONICAL_URL}${RESUME_PATH}`;
  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    "@id": url,
    url,
    name: RESUME_META_TITLE,
    description: RESUME_META_DESCRIPTION,
    inLanguage: "en",
    dateModified: updated,
    isPartOf: { "@id": WEBSITE_SCHEMA_ID },
    mainEntity: personSchema(),
  };
};

export const ResumeJsonLd = ({ updated }: { updated: string }) => (
  <script
    type="application/ld+json"
    dangerouslySetInnerHTML={{ __html: serializeJsonLd(resumeJsonLd(updated)) }}
  />
);
