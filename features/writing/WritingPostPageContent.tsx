import { NextLinks } from "components/hairline/NextLinks/NextLinks";
import { WritingPostBody } from "features/writing/WritingPostBody";
import { WritingPostCrumbs } from "features/writing/WritingPostCrumbs";
import { WritingPostHeader } from "features/writing/WritingPostHeader";
import { WritingPostMore } from "features/writing/WritingPostMore";
import { WritingPostRelated } from "features/writing/WritingPostRelated";
import { WritingPostSources } from "features/writing/WritingPostSources";
import { WritingPostTicker } from "features/writing/WritingPostTicker";
import type { WritingListPost } from "features/writing/writingModel";
import { WRITING_ARTICLE_NEXT_LABEL, WRITING_ARTICLE_NEXT_LINKS } from "data/writing";
import type { DiagramSpec } from "utils/diagramBlocks";
import type { PostHeading } from "utils/headings";
import type { PostRelated } from "utils/postRelated";
import type { PostSource } from "utils/posts";

export interface WritingArticle {
  slug: string;
  title: string;
  date: string;
  updated?: string;
  readingMinutes: number;
  excerpt: string;
  tags: string[];
  sources: PostSource[];
  contentHtml: string;
  headings: PostHeading[];
  diagrams: DiagramSpec[];
}

interface WritingPostPageContentProps {
  post: WritingArticle;
  related: PostRelated;
  posts: readonly Pick<WritingListPost, "slug" | "title" | "date">[];
}

export const WritingPostPageContent = ({ post, related, posts }: WritingPostPageContentProps) => (
  <main id="main-content" tabIndex={-1}>
    <WritingPostCrumbs title={post.title} />
    <WritingPostTicker
      items={[
        post.title,
        ...post.headings.filter((heading) => heading.level === 2).map((heading) => heading.text),
      ]}
    />
    <article aria-labelledby="post-title">
      <WritingPostHeader
        titleId="post-title"
        title={post.title}
        excerpt={post.excerpt}
        date={post.date}
        updated={post.updated}
        readingMinutes={post.readingMinutes}
        tags={post.tags}
      />
      <WritingPostBody
        contentHtml={post.contentHtml}
        headings={post.headings}
        diagrams={post.diagrams}
      />
      <WritingPostSources sources={post.sources} />
    </article>
    <WritingPostRelated related={related} />
    <WritingPostMore posts={posts} currentSlug={post.slug} />
    <NextLinks label={WRITING_ARTICLE_NEXT_LABEL} links={WRITING_ARTICLE_NEXT_LINKS} />
  </main>
);
