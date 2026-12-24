export const SEARCH_INDEX_PATH = "/search-index.json";

export const SEARCH_GROUPS = [
  "recent",
  "pages",
  "case-studies",
  "writing",
  "open-source",
  "contributions",
  "experience",
  "playground",
  "components",
  "sections",
] as const;

export type SearchGroup = (typeof SEARCH_GROUPS)[number];

export const SEARCH_GROUP_LABELS: Record<SearchGroup, string> = {
  recent: "Recent",
  pages: "Pages",
  "case-studies": "Case studies",
  writing: "Writing",
  "open-source": "Open-source projects",
  contributions: "Upstream contributions",
  experience: "Experience",
  playground: "Playground",
  components: "Design system components",
  sections: "On the site",
};

export const SEARCH_DIALOG_TITLE = "Search the site";

export const SEARCH_INPUT_LABEL = "Search pages, case studies, writing and labs";

export const SEARCH_RESULTS_LABEL = "Results";

export const SEARCH_INPUT_PLACEHOLDER = "Type to search";

export const SEARCH_LOADING = "Loading the index";

export const SEARCH_LOAD_FAILED =
  "The search index didn't load. Check the connection and open search again.";

export const searchEmptyTitle = (query: string): string => `Nothing matches “${query}”`;

export const SEARCH_EMPTY_HINT =
  "Try a project, technology or page name, such as LedgerGuard, design system or resume.";

export const searchResultCount = (count: number): string =>
  count === 1 ? "1 result" : `${count} results`;

export const SEARCH_HINTS = [
  { keys: "↑ ↓", label: "move" },
  { keys: "Enter", label: "open" },
  { keys: "Esc", label: "close" },
] as const;

export const SEARCH_RECENT_LIMIT = 5;

export const SEARCH_GROUP_LIMIT = 6;

export const SEARCH_CONTACT_TITLE = "Contact";

export const SEARCH_RESUME_PDF_TITLE = "Resume PDF";
export const SEARCH_RESUME_FR_TITLE = "Resume in French (CV en français)";

export const SEARCH_PAGE_KEYWORDS: Record<string, string> = {
  "/": "home about senior software engineer montreal",
  "/portfolio": "work projects case studies",
  "/resume": "resume cv experience skills hire",
  "/resume/fr": "french français francais cv curriculum vitae montréal québec quebec",
  "/open-source": "github oss maintainer pull requests",
  "/writing": "blog articles notes posts",
  "/engineering-principles": "principles values how i work",
  "/engineering/quality": "tests coverage ci budgets accessibility checks",
  "/now": "current focus status",
  "/playground": "labs experiments demos",
  "/#contact": "hire message get in touch book a call",
};

export const searchLabDetail = (labTitle: string): string => `${labTitle} lab`;
