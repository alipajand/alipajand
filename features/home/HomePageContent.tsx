import { Fragment, type ReactNode } from "react";

import { Contact } from "components/Contact/Contact";
import { ChapterRail } from "components/hairline/ChapterRail/ChapterRail";
import { DisplayWord } from "components/hairline/DisplayWord/DisplayWord";
import { Ticker } from "components/hairline/Ticker/Ticker";
import type { WritingPost } from "components/Writing/WritingPost";
import { HomeExperience } from "features/home/HomeExperience";
import { HomeHero } from "features/home/HomeHero";
import { HomeOpenSource } from "features/home/HomeOpenSource";
import { HomePlayground } from "features/home/HomePlayground";
import { HomePrinciples } from "features/home/HomePrinciples";
import { HomeSelectedWork } from "features/home/HomeSelectedWork";
import { HomeWriting } from "features/home/HomeWriting";
import {
  HOME_SECTION_INDEX_LABEL,
  HOME_SECTIONS,
  type HomeSectionId,
  HOMEPAGE_CAPABILITY_TICKER,
  HOMEPAGE_DISPLAY_WORDS,
  HOMEPAGE_WRITING_HEADING,
} from "data/homepage";

interface HomePageContentProps {
  writingFeatured: WritingPost | null;
  writingRecent: WritingPost[];
}

export const HomePageContent = ({ writingFeatured, writingRecent }: HomePageContentProps) => {
  const hasWriting = writingFeatured !== null || writingRecent.length > 0;
  const content: Record<HomeSectionId, ReactNode> = {
    "case-studies": <HomeSelectedWork />,
    experience: <HomeExperience />,
    "open-source-work": <HomeOpenSource />,
    playground: <HomePlayground />,
    principles: <HomePrinciples />,
    writing: hasWriting ? (
      <HomeWriting
        featured={writingFeatured}
        posts={writingRecent}
        heading={HOMEPAGE_WRITING_HEADING}
      />
    ) : null,
    contact: <Contact />,
  };
  const sections = HOME_SECTIONS.filter((section) => content[section.id] !== null);

  return (
    <main id="main-content" tabIndex={-1}>
      <DisplayWord words={HOMEPAGE_DISPLAY_WORDS} variant="hero" motion="scroll" reach={0.42} />
      <HomeHero />
      <Ticker items={HOMEPAGE_CAPABILITY_TICKER} icon="ring" direction={1} />
      <ChapterRail chapters={sections} label={HOME_SECTION_INDEX_LABEL} />
      {sections.map((section) => (
        <Fragment key={section.id}>{content[section.id]}</Fragment>
      ))}
    </main>
  );
};
