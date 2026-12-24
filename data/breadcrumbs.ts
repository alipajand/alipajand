export const BREADCRUMB_HOME_LABEL = "Home";

export const BREADCRUMB_PORTFOLIO_LABEL = "Portfolio";

export const BREADCRUMB_PRESENTATION_LABEL = "Presentation";

export const BREADCRUMB_WRITING_LABEL = "Writing";

export const BREADCRUMB_ENGINEERING_PRINCIPLES_LABEL = "Engineering Principles";

export const BREADCRUMB_ENGINEERING_QUALITY_LABEL = "Engineering quality";

export const BREADCRUMB_NOW_LABEL = "Now";

export const BREADCRUMB_OPEN_SOURCE_LABEL = "Open source";

export const BREADCRUMB_RESUME_LABEL = "Resume";
export const BREADCRUMB_RESUME_FR_LABEL = "Français";

export type BreadcrumbNavItem = {
  label: string;
  href?: string;
};

export const portfolioIndexBreadcrumbs = (): BreadcrumbNavItem[] => [
  { label: BREADCRUMB_HOME_LABEL, href: "/" },
  { label: BREADCRUMB_PORTFOLIO_LABEL },
];

export const portfolioCaseStudyBreadcrumbs = (projectName: string): BreadcrumbNavItem[] => [
  { label: BREADCRUMB_HOME_LABEL, href: "/" },
  { label: BREADCRUMB_PORTFOLIO_LABEL, href: "/portfolio" },
  { label: projectName },
];

export const portfolioPresentationBreadcrumbs = (
  projectName: string,
  slug: string
): BreadcrumbNavItem[] => [
  { label: BREADCRUMB_HOME_LABEL, href: "/" },
  { label: BREADCRUMB_PORTFOLIO_LABEL, href: "/portfolio" },
  { label: projectName, href: `/portfolio/${slug}` },
  { label: BREADCRUMB_PRESENTATION_LABEL },
];

export const writingIndexBreadcrumbs = (): BreadcrumbNavItem[] => [
  { label: BREADCRUMB_HOME_LABEL, href: "/" },
  { label: BREADCRUMB_WRITING_LABEL },
];

export const writingPostBreadcrumbs = (postTitle: string): BreadcrumbNavItem[] => [
  { label: BREADCRUMB_HOME_LABEL, href: "/" },
  { label: BREADCRUMB_WRITING_LABEL, href: "/writing" },
  { label: postTitle },
];

export const engineeringPrinciplesBreadcrumbs = (): BreadcrumbNavItem[] => [
  { label: BREADCRUMB_HOME_LABEL, href: "/" },
  { label: BREADCRUMB_ENGINEERING_PRINCIPLES_LABEL },
];

export const engineeringQualityBreadcrumbs = (): BreadcrumbNavItem[] => [
  { label: BREADCRUMB_HOME_LABEL, href: "/" },
  { label: BREADCRUMB_ENGINEERING_QUALITY_LABEL },
];

export const nowBreadcrumbs = (): BreadcrumbNavItem[] => [
  { label: BREADCRUMB_HOME_LABEL, href: "/" },
  { label: BREADCRUMB_NOW_LABEL },
];

export const openSourceBreadcrumbs = (): BreadcrumbNavItem[] => [
  { label: BREADCRUMB_HOME_LABEL, href: "/" },
  { label: BREADCRUMB_OPEN_SOURCE_LABEL },
];

export const resumeBreadcrumbs = (): BreadcrumbNavItem[] => [
  { label: BREADCRUMB_HOME_LABEL, href: "/" },
  { label: BREADCRUMB_RESUME_LABEL },
];

export const resumeFrBreadcrumbs = (): BreadcrumbNavItem[] => [
  { label: BREADCRUMB_HOME_LABEL, href: "/" },
  { label: BREADCRUMB_RESUME_LABEL, href: "/resume" },
  { label: BREADCRUMB_RESUME_FR_LABEL },
];

export const BREADCRUMB_PLAYGROUND_LABEL = "Playground";

export const playgroundBreadcrumbs = (): BreadcrumbNavItem[] => [
  { label: BREADCRUMB_HOME_LABEL, href: "/" },
  { label: BREADCRUMB_PLAYGROUND_LABEL },
];

export const playgroundLabBreadcrumbs = (labTitle: string): BreadcrumbNavItem[] => [
  { label: BREADCRUMB_HOME_LABEL, href: "/" },
  { label: BREADCRUMB_PLAYGROUND_LABEL, href: "/playground" },
  { label: labTitle },
];
