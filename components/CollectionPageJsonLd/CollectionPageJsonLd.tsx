import { CANONICAL_URL, PERSON_SCHEMA_ID, WEBSITE_SCHEMA_ID } from "data/site";
import { serializeJsonLd } from "utils/jsonLd";

export interface CollectionPageJsonLdItem {
  url: string;
  name: string;
  description?: string;
  type: string;
  properties?: Record<string, unknown>;
}

/** Something the page discusses but the person did not author, e.g. an upstream project. */
export interface CollectionPageJsonLdMention {
  url: string;
  name: string;
  type: string;
  properties?: Record<string, unknown>;
}

interface CollectionPageJsonLdProps {
  url: string;
  id?: string;
  name: string;
  description: string;
  /** The person's own work: each item is marked as authored by them. */
  items: CollectionPageJsonLdItem[];
  /** Work by others that the page mentions. No author is claimed for these. */
  mentions?: CollectionPageJsonLdMention[];
}

export const CollectionPageJsonLd = ({
  url,
  id,
  name,
  description,
  items,
  mentions = [],
}: CollectionPageJsonLdProps) => {
  const schema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": id ?? url,
    url,
    name,
    description,
    inLanguage: "en",
    isPartOf: { "@id": WEBSITE_SCHEMA_ID },
    author: { "@id": PERSON_SCHEMA_ID },
    about: { "@id": PERSON_SCHEMA_ID },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: items.length,
      itemListElement: items.map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: item.url,
        item: {
          "@type": item.type,
          "@id": item.url,
          url: item.url,
          name: item.name,
          ...(item.description ? { description: item.description } : {}),
          author: { "@id": PERSON_SCHEMA_ID, url: CANONICAL_URL },
          ...item.properties,
        },
      })),
    },
    ...(mentions.length > 0
      ? {
          mentions: mentions.map((mention) => ({
            "@type": mention.type,
            "@id": mention.url,
            url: mention.url,
            name: mention.name,
            ...mention.properties,
          })),
        }
      : {}),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }}
    />
  );
};
