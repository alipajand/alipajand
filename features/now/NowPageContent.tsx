import { NextLinks } from "components/hairline/NextLinks/NextLinks";
import { NowBreadcrumbs } from "features/now/NowBreadcrumbs";
import { NowDisplay } from "features/now/NowDisplay";
import { NowIntro } from "features/now/NowIntro";
import { NowSnapshot } from "features/now/NowSnapshot";
import { NowStack } from "features/now/NowStack";
import { NowWeekRuler } from "features/now/NowWeekRuler";
import { nowBreadcrumbs } from "data/breadcrumbs";
import { NOW_STACK_SECTION_ID, NOW_YEAR } from "data/now";
import { PAGE_NEXT_LINKS, PAGE_NEXT_LINKS_ARIA_LABEL } from "data/pageChrome";
import { buildNowSections } from "utils/now";

const sections = buildNowSections();
const stackSection = sections.find((section) => section.id === NOW_STACK_SECTION_ID);
const cellSections = sections.filter((section) => section !== stackSection);

export const NowPageContent = () => (
  <main id="main-content" tabIndex={-1}>
    <NowBreadcrumbs items={nowBreadcrumbs()} />
    <NowDisplay year={NOW_YEAR} />
    <NowIntro />
    <NowWeekRuler />
    <NowSnapshot sections={cellSections} />
    {stackSection ? <NowStack section={stackSection} position={cellSections.length + 1} /> : null}
    <NextLinks links={PAGE_NEXT_LINKS} label={PAGE_NEXT_LINKS_ARIA_LABEL} />
  </main>
);
