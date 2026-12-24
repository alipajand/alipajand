"use client";

import { type ComponentType, useEffect, useState } from "react";

import { startAnalyticsQueue, trackLinkClick } from "utils/analytics";

/**
 * Vercel Web Analytics: page views, plus the clicks that count as a conversion wherever the
 * link is rendered. It sets no cookie and stores nothing in the browser.
 *
 * Vercel's component is fetched once the page is interactive, so counting a visit never delays
 * reading the page and stays out of every route's JavaScript budget. Events sent before it
 * arrives wait in a queue.
 */
export const Analytics = () => {
  const [VercelAnalytics, setVercelAnalytics] = useState<ComponentType | null>(null);

  useEffect(() => {
    startAnalyticsQueue();
    let mounted = true;
    import("@vercel/analytics/next").then(
      (module) => {
        if (mounted) setVercelAnalytics(() => module.Analytics);
      },
      // The chunk failed to load: this visit goes uncounted, and the page is unaffected.
      () => {}
    );
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const onClick = (event: MouseEvent) => trackLinkClick(event.target);
    // A middle click opens the link in a new tab and fires auxclick, never click.
    const onAuxClick = (event: MouseEvent) => {
      if (event.button === 1) trackLinkClick(event.target);
    };
    document.addEventListener("click", onClick);
    document.addEventListener("auxclick", onAuxClick);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("auxclick", onAuxClick);
    };
  }, []);

  return VercelAnalytics ? <VercelAnalytics /> : null;
};
