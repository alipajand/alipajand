import { NextLinks } from "components/hairline/NextLinks/NextLinks";
import { WritingLaunchBack } from "features/writing/WritingLaunchBack";
import { WritingLaunchHeader } from "features/writing/WritingLaunchHeader";
import { WritingLaunchScene } from "features/writing/WritingLaunchScene";
import { WritingPostBody } from "features/writing/WritingPostBody";
import { WritingPostCrumbs } from "features/writing/WritingPostCrumbs";
import { WritingPostRelated } from "features/writing/WritingPostRelated";
import { WritingPostSources } from "features/writing/WritingPostSources";
import type { WritingArticle } from "features/writing/WritingPostPageContent";
import { WRITING_INDEX_NEXT_LABEL, WRITING_INDEX_NEXT_LINKS } from "data/writing";
import type { PostRelated } from "utils/postRelated";

interface WritingLaunchPageContentProps {
  post: WritingArticle;
  related: PostRelated;
}

export const WritingLaunchPageContent = ({ post, related }: WritingLaunchPageContentProps) => (
  <main id="main-content" tabIndex={-1}>
    <WritingPostCrumbs title={post.title} wrap />
    <article aria-labelledby="post-title">
      <WritingLaunchHeader
        titleId="post-title"
        title={post.title}
        excerpt={post.excerpt}
        date={post.date}
        readingMinutes={post.readingMinutes}
        tags={post.tags}
      />
      <WritingLaunchScene />
      <WritingPostBody
        contentHtml={post.contentHtml}
        headings={post.headings}
        diagrams={post.diagrams}
        variant="launch"
      />
      <WritingPostSources sources={post.sources} />
    </article>
    <WritingPostRelated related={related} />
    <WritingLaunchBack />
    <NextLinks label={WRITING_INDEX_NEXT_LABEL} links={WRITING_INDEX_NEXT_LINKS} />
  </main>
);
