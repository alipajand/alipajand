import { SectionFoot, SectionHead } from "components/hairline/SectionHead/SectionHead";
import { COMPONENT_DOCS } from "data/designSystem/components";
import { COMPOSITION_EXPERIMENTS } from "data/designSystem/compositions";
import {
  HOME_PLAYGROUND_ALL_LABS,
  HOME_PLAYGROUND_CTA,
  HOME_PLAYGROUND_HEADING,
  HOME_PLAYGROUND_LEDE,
  homePlaygroundCount,
} from "data/homepage";
import { PLAYGROUND_LABS } from "data/playground";

const SECTION_ID = "playground";

export const HomePlayground = () => (
  <section id={SECTION_ID} aria-labelledby={`${SECTION_ID}-heading`}>
    <SectionHead
      title={HOME_PLAYGROUND_HEADING}
      titleId={`${SECTION_ID}-heading`}
      lede={HOME_PLAYGROUND_LEDE}
      action={HOME_PLAYGROUND_CTA}
    />
    <SectionFoot
      count={homePlaygroundCount(
        PLAYGROUND_LABS.length,
        COMPONENT_DOCS.length,
        COMPOSITION_EXPERIMENTS.length
      )}
      action={HOME_PLAYGROUND_ALL_LABS}
    />
  </section>
);
