import {
  CANONICAL_URL,
  PERSON_SCHEMA_ID,
  SITE_META_DESCRIPTION,
  SITE_NAME,
  TAGLINE,
} from "data/site";
import { PROFILE_IMAGE_VARIANTS, profileImagePath } from "data/profileImage";
import { serializeJsonLd } from "utils/jsonLd";
import { personSchema as buildPersonSchema, profileImageUrls } from "utils/personSchema";

export const HomeStructuredData = () => {
  const personSchema = { "@context": "https://schema.org", ...buildPersonSchema() };

  const profilePageSchema = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    name: `${SITE_NAME} | ${TAGLINE}`,
    url: CANONICAL_URL,
    description: SITE_META_DESCRIPTION,
    mainEntity: {
      "@id": PERSON_SCHEMA_ID,
    },
    image: profileImageUrls,
    primaryImageOfPage: {
      "@type": "ImageObject",
      url: `${CANONICAL_URL}${profileImagePath("1x1")}`,
      width: PROFILE_IMAGE_VARIANTS["1x1"].width,
      height: PROFILE_IMAGE_VARIANTS["1x1"].height,
      caption: `${SITE_NAME} | ${TAGLINE}`,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(personSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(profilePageSchema) }}
      />
    </>
  );
};
