import type { Metadata } from "next";

import { BreadcrumbJsonLd } from "components/BreadcrumbJsonLd/BreadcrumbJsonLd";
import { CollectionPageJsonLd } from "components/CollectionPageJsonLd/CollectionPageJsonLd";
import { PlaygroundIndex } from "features/playground/PlaygroundIndex";
import { playgroundBreadcrumbs } from "data/breadcrumbs";
import {
  PLAYGROUND_LABS,
  PLAYGROUND_META_DESCRIPTION,
  PLAYGROUND_META_TITLE,
  PLAYGROUND_PATH,
} from "data/playground";
import { CANONICAL_URL } from "data/site";
import { toBreadcrumbJsonLdItems } from "utils/breadcrumbs";
import { buildPlaygroundMetadata } from "utils/metadata";

export const metadata: Metadata = buildPlaygroundMetadata();

export default function PlaygroundPage() {
  const url = `${CANONICAL_URL}${PLAYGROUND_PATH}`;
  return (
    <>
      <BreadcrumbJsonLd items={toBreadcrumbJsonLdItems(playgroundBreadcrumbs(), url)} />
      <CollectionPageJsonLd
        url={url}
        name={PLAYGROUND_META_TITLE}
        description={PLAYGROUND_META_DESCRIPTION}
        items={PLAYGROUND_LABS.map((lab) => ({
          url: `${CANONICAL_URL}${lab.href}`,
          name: lab.title,
          description: lab.summary,
          type: "WebPage",
        }))}
      />
      <PlaygroundIndex />
    </>
  );
}
