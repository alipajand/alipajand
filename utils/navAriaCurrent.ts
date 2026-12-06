/** A primary link is current on its own page and on every page below it; links to a hash never are. */
export const navLinkAriaCurrent = (href: string, pathname: string | null): "page" | undefined => {
  if (pathname == null || href.includes("#")) return undefined;
  return pathname === href || pathname.startsWith(`${href}/`) ? "page" : undefined;
};

export const homeBrandAriaCurrent = (pathname: string | null): "page" | undefined => {
  if (pathname == null) return undefined;
  return pathname === "/" ? "page" : undefined;
};
