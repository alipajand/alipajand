import { EDUCATION } from "data/experience";
import { LINKS } from "data/links";
import {
  CANONICAL_URL,
  KEYWORDS,
  PERSON_SCHEMA_ADDRESS_COUNTRY,
  PERSON_SCHEMA_ADDRESS_LOCALITY,
  PERSON_SCHEMA_ADDRESS_REGION,
  PERSON_SCHEMA_ID,
  PERSON_SCHEMA_JOB_TITLE,
  SITE_META_DESCRIPTION,
  SITE_NAME,
} from "data/site";
import { PROFILE_IMAGE_VARIANTS, profileImagePath } from "data/profileImage";

export const profileImageUrls = (
  Object.keys(PROFILE_IMAGE_VARIANTS) as (keyof typeof PROFILE_IMAGE_VARIANTS)[]
).map((variant) => `${CANONICAL_URL}${profileImagePath(variant)}`);

/** The one Person record. Every page that describes Ali embeds this, so the graph never forks. */
export const personSchema = () => ({
  "@id": PERSON_SCHEMA_ID,
  "@type": "Person",
  name: SITE_NAME,
  url: CANONICAL_URL,
  jobTitle: PERSON_SCHEMA_JOB_TITLE,
  description: SITE_META_DESCRIPTION,
  image: profileImageUrls,
  knowsAbout: KEYWORDS,
  knowsLanguage: ["English", "French"],
  alumniOf: [...new Set(EDUCATION.map((entry) => entry.institution))].map((name) => ({
    "@type": "CollegeOrUniversity",
    name,
  })),
  address: {
    "@type": "PostalAddress",
    addressLocality: PERSON_SCHEMA_ADDRESS_LOCALITY,
    addressRegion: PERSON_SCHEMA_ADDRESS_REGION,
    addressCountry: PERSON_SCHEMA_ADDRESS_COUNTRY,
  },
  sameAs: [
    LINKS.find((link) => link.label === "GitHub")?.href,
    LINKS.find((link) => link.label === "LinkedIn")?.href,
  ].filter((url): url is string => Boolean(url)),
});
