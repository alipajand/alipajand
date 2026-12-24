import { track } from "@vercel/analytics";

/**
 * Custom events sent to Vercel Web Analytics on top of page views. They carry no form content
 * and nothing that identifies a visitor: an event name and, for a failure, why it failed.
 */
export const ANALYTICS_EVENTS = {
  contactSent: "Contact form sent",
  contactFailed: "Contact form failed",
  resumeDownloaded: "Resume PDF downloaded",
  callBookingOpened: "Call booking opened",
} as const;

export type ContactFailureReason = "rate-limited" | "rejected" | "server" | "network";

export const contactFailureReason = (status: number): ContactFailureReason =>
  status === 429 ? "rate-limited" : status === 400 ? "rejected" : "server";

export const trackContactSent = () => track(ANALYTICS_EVENTS.contactSent);

export const trackContactFailed = (reason: ContactFailureReason) =>
  track(ANALYTICS_EVENTS.contactFailed, { reason });

/**
 * Written out, not imported from data/resume and data/links: this module is in every page's
 * JavaScript, and those modules would come with it. The spec holds the two copies together.
 */
export const TRACKED_RESUME_PDF_PATH = "/ali-pajand-resume.pdf";
export const TRACKED_BOOKING_HREF = "https://calendly.com/alipajand/intro";

/** The event a click on a link to `href` counts as, if any. */
export const linkClickEvent = (href: string | null): string | null => {
  if (!href) return null;
  if (href === TRACKED_RESUME_PDF_PATH) return ANALYTICS_EVENTS.resumeDownloaded;
  if (href.startsWith(TRACKED_BOOKING_HREF)) return ANALYTICS_EVENTS.callBookingOpened;
  return null;
};

export const trackLinkClick = (target: EventTarget | null) => {
  if (!(target instanceof Element)) return;
  const event = linkClickEvent(target.closest("a")?.getAttribute("href") ?? null);
  if (event) track(event);
};
