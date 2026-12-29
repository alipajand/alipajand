import { render, screen, within } from "@testing-library/react";

import { Contact } from "components/Contact/Contact";
import {
  CONTACT_LINKS_ARIA_LABEL,
  CONTACT_SECTION_BODY,
  CONTACT_SECTION_HEADING,
} from "data/contact";
import { CONTACT_FIELD_MESSAGE_HINT } from "data/contactForm";
import { CONTACT_FORM_LEDE } from "data/site";

describe("Contact", () => {
  describe("default rendering", () => {
    it("should render the section with id contact", () => {
      render(<Contact />);

      const section = document.getElementById("contact");
      expect(section).toBeInTheDocument();
    });

    it("should render the contact heading", () => {
      render(<Contact />);

      expect(screen.getByRole("heading", { name: CONTACT_SECTION_HEADING })).toBeInTheDocument();
    });

    it("should hold the direct links beside the form, so the page needs one contact block", () => {
      render(<Contact />);

      const links = within(screen.getByRole("list", { name: CONTACT_LINKS_ARIA_LABEL }));
      expect(links.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual([
        "https://calendly.com/alipajand/intro",
        "https://linkedin.com/in/alipajand",
        "https://github.com/alipajand",
      ]);
      expect(screen.queryByRole("link", { name: /email/i })).toBeNull();
      expect(document.querySelector('a[href^="mailto:"]')).toBeNull();
      expect(screen.getByRole("link", { name: /what i'm working on now/i })).toHaveAttribute(
        "href",
        "/now"
      );
    });

    it("should render reasons list and form jump CTA", () => {
      render(<Contact />);
      expect(screen.getByRole("heading", { name: /get in touch/i })).toBeInTheDocument();
    });

    it("should say what to write about", () => {
      render(<Contact />);
      expect(screen.getByText(CONTACT_SECTION_BODY)).toBeInTheDocument();
    });

    it("should keep the form introduction distinct from the message-field hint", () => {
      render(<Contact />);

      expect(CONTACT_FORM_LEDE).not.toBe(CONTACT_FIELD_MESSAGE_HINT);
      expect(screen.getByText(CONTACT_FORM_LEDE)).toBeInTheDocument();
      expect(screen.getByText(CONTACT_FIELD_MESSAGE_HINT)).toBeInTheDocument();
    });
  });
});
