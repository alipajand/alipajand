"use client";

import { type ComponentType, useEffect, useState } from "react";

import { trackLinkClick } from "utils/analytics";

/**
 * Vercel Web Analytics: page views, plus the clicks that count as a conversion wherever the
 * link is rendered. It sets no cookie and stores nothing in the browser.
 *
 * Vercel's component is fetched once the page is interactive, so counting a visit never delays
 * reading the page and stays out of every route's JavaScript budget.
 */
export const Analytics = () => {
  const [VercelAnalytics, setVercelAnalytics] = useState<ComponentType | null>(null);

  useEffect(() => {
    let mounted = true;
    void import("@vercel/analytics/next").then((module) => {
      if (mounted) setVercelAnalytics(() => module.Analytics);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const onClick = (event: MouseEvent) => trackLinkClick(event.target);
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return VercelAnalytics ? <VercelAnalytics /> : null;
};
