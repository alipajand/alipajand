import { track } from "@vercel/analytics";

import { LINKS } from "data/links";
import { RESUME_PDF_PATH } from "data/resume";
import {
  ANALYTICS_EVENTS,
  contactFailureReason,
  linkClickEvent,
  startAnalyticsQueue,
  trackContactFailed,
  TRACKED_BOOKING_HREF,
  TRACKED_RESUME_PDF_PATH,
  trackContactSent,
  trackLinkClick,
  trackLinkOpened,
} from "utils/analytics";

jest.mock("@vercel/analytics", () => ({ track: jest.fn() }));

const BOOKING_HREF = LINKS.find((link) => link.label === "Book a call")!.href;

describe("analytics events", () => {
  beforeEach(() => {
    jest.mocked(track).mockClear();
  });

  it("should watch the links the site renders", () => {
    expect(TRACKED_RESUME_PDF_PATH).toBe(RESUME_PDF_PATH);
    expect(TRACKED_BOOKING_HREF).toBe(BOOKING_HREF);
  });

  describe("linkClickEvent", () => {
    it("should count the resume PDF as a download", () => {
      expect(linkClickEvent(RESUME_PDF_PATH)).toBe(ANALYTICS_EVENTS.resumeDownloaded);
    });

    it("should count the booking link, with or without a query", () => {
      expect(linkClickEvent(BOOKING_HREF)).toBe(ANALYTICS_EVENTS.callBookingOpened);
      expect(linkClickEvent(`${BOOKING_HREF}?month=2027-01`)).toBe(
        ANALYTICS_EVENTS.callBookingOpened
      );
    });

    it.each([null, "", "/resume", "/portfolio", "https://github.com/alipajand"])(
      "should not count %p",
      (href) => {
        expect(linkClickEvent(href)).toBeNull();
      }
    );
  });

  describe("trackLinkClick", () => {
    const link = (href: string): HTMLElement => {
      document.body.innerHTML = `<a href="${href}"><span>Label</span></a>`;
      return document.querySelector("span")!;
    };

    it("should send the event for a click inside a counted link", () => {
      trackLinkClick(link(RESUME_PDF_PATH));

      expect(track).toHaveBeenCalledTimes(1);
      expect(track).toHaveBeenCalledWith(ANALYTICS_EVENTS.resumeDownloaded);
    });

    it("should send nothing for any other link, or for a click outside a link", () => {
      trackLinkClick(link("/portfolio"));
      trackLinkClick(document.body);
      trackLinkClick(null);

      expect(track).not.toHaveBeenCalled();
    });
  });

  describe("trackLinkOpened", () => {
    it("should send the event for a counted address opened without a link", () => {
      trackLinkOpened(RESUME_PDF_PATH);

      expect(track).toHaveBeenCalledTimes(1);
      expect(track).toHaveBeenCalledWith(ANALYTICS_EVENTS.resumeDownloaded);
    });

    it("should send nothing for any other address", () => {
      trackLinkOpened("/portfolio");
      trackLinkOpened(null);

      expect(track).not.toHaveBeenCalled();
    });
  });

  describe("startAnalyticsQueue", () => {
    afterEach(() => {
      delete window.va;
      delete window.vaq;
    });

    it("should hold events for Vercel's script to read", () => {
      startAnalyticsQueue();
      window.va?.("event", { name: ANALYTICS_EVENTS.contactSent });
      window.va?.("pageview", { path: "/resume" });

      expect(window.vaq).toEqual([
        ["event", { name: ANALYTICS_EVENTS.contactSent }],
        ["pageview", { path: "/resume" }],
      ]);
    });

    it("should leave a queue that already exists in place", () => {
      const existing = jest.fn();
      window.va = existing;

      startAnalyticsQueue();

      expect(window.va).toBe(existing);
    });
  });

  describe("contact form", () => {
    it.each([
      [429, "rate-limited"],
      [400, "rejected"],
      [500, "server"],
      [503, "server"],
    ])("should read status %i as %s", (status, reason) => {
      expect(contactFailureReason(status)).toBe(reason);
    });

    it("should send a message sent with no data attached", () => {
      trackContactSent();

      expect(track).toHaveBeenCalledWith(ANALYTICS_EVENTS.contactSent);
    });

    it("should send a failure with only its reason", () => {
      trackContactFailed("network");

      expect(track).toHaveBeenCalledWith(ANALYTICS_EVENTS.contactFailed, { reason: "network" });
    });
  });
});
