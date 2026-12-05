import { act, fireEvent, render, screen } from "@testing-library/react";
import { useRef, useState } from "react";
import { renderToString } from "react-dom/server";

import { Badge, EvidenceBadge } from "components/hairline/Badge/Badge";
import { Button, LinkButton } from "components/hairline/Button/Button";
import { Dialog } from "components/hairline/Dialog/Dialog";
import { Disclosure } from "components/hairline/Disclosure/Disclosure";
import { Reveal } from "components/hairline/Reveal/Reveal";
import { RouteTransition } from "components/hairline/RouteTransition/RouteTransition";
import { SegmentedControl } from "components/hairline/SegmentedControl/SegmentedControl";
import { ThemeSwitch } from "components/hairline/ThemeSwitch/ThemeSwitch";
import { VisuallyHidden } from "components/hairline/VisuallyHidden/VisuallyHidden";
import { EVIDENCE_DESCRIPTIONS, EVIDENCE_KINDS, EVIDENCE_LABELS } from "data/evidence";
import { installMatchMedia } from "utils/motion/testEnvironment";
import { resetThemeForTests, THEME_ATTRIBUTE, THEME_STORAGE_KEY } from "utils/theme/theme";

describe("Button", () => {
  it("should default to type button and pass clicks through", () => {
    const onClick = jest.fn();
    render(<Button onClick={onClick}>Copy</Button>);
    const button = screen.getByRole("button", { name: "Copy" });
    expect(button).toHaveAttribute("type", "button");
    expect(button).not.toHaveAttribute("aria-disabled");
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("should stay focusable when disabled and ignore clicks", () => {
    const onClick = jest.fn();
    render(
      <Button disabled onClick={onClick}>
        Send
      </Button>
    );
    const button = screen.getByRole("button", { name: "Send" });
    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(button).not.toBeDisabled();
    button.focus();
    expect(button).toHaveFocus();
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("should announce work in progress and ignore clicks while loading", () => {
    const onClick = jest.fn();
    render(
      <Button loading loadingLabel="Sending" onClick={onClick} variant="solid" block>
        Send
      </Button>
    );
    const button = screen.getByRole("button", { name: "Send (Sending)" });
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("should allow a submit button when asked", () => {
    render(<Button type="submit">Send</Button>);
    expect(screen.getByRole("button")).toHaveAttribute("type", "submit");
  });
});

describe("LinkButton", () => {
  it("should keep internal navigation a plain link", () => {
    render(<LinkButton href="/portfolio">Portfolio</LinkButton>);
    const link = screen.getByRole("link", { name: "Portfolio" });
    expect(link).toHaveAttribute("href", "/portfolio");
    expect(link).not.toHaveAttribute("target");
  });

  it("should open external links in a new tab without an opener", () => {
    render(
      <LinkButton href="https://github.com/alipajand" external className="extra">
        GitHub (opens in a new tab)
      </LinkButton>
    );
    const link = screen.getByRole("link", { name: "GitHub (opens in a new tab)" });
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(link).toHaveClass("extra");
  });

  it("should use a plain anchor for mail links in the same tab", () => {
    render(<LinkButton href="mailto:hello@example.com">Email</LinkButton>);
    expect(screen.getByRole("link", { name: "Email" })).not.toHaveAttribute("target");
  });
});

describe("Badge", () => {
  it("should render a non-interactive label", () => {
    render(<Badge variant="chip">TypeScript</Badge>);
    expect(screen.getByText("TypeScript").tagName).toBe("SPAN");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it.each(EVIDENCE_KINDS)("should spell out the %s evidence kind for everyone", (kind) => {
    const { container } = render(<EvidenceBadge kind={kind} source="CI logs" />);
    const badge = container.querySelector(`[data-evidence="${kind}"]`);
    expect(badge).toHaveTextContent(EVIDENCE_LABELS[kind]);
    expect(badge).toHaveTextContent(EVIDENCE_DESCRIPTIONS[kind]);
    expect(badge).toHaveTextContent("Source: CI logs");
    expect(badge?.querySelector('[aria-hidden="true"]')).toHaveAttribute("data-kind", kind);
  });

  it("should leave the source out when there is none", () => {
    const { container } = render(<EvidenceBadge kind="illustrative" />);
    expect(container).not.toHaveTextContent("Source:");
  });
});

describe("VisuallyHidden", () => {
  it("should keep text in the accessibility tree and allow a block element", () => {
    render(
      <>
        <VisuallyHidden>inline</VisuallyHidden>
        <VisuallyHidden as="div" role="status" className="extra">
          block
        </VisuallyHidden>
      </>
    );
    expect(screen.getByText("inline").tagName).toBe("SPAN");
    expect(screen.getByRole("status")).toHaveTextContent("block");
    expect(screen.getByRole("status").tagName).toBe("DIV");
    expect(screen.getByRole("status")).toHaveClass("extra");
  });
});

describe("SegmentedControl", () => {
  const options = [
    { value: "a", label: "Alpha" },
    { value: "b", label: "Beta" },
  ] as const;

  it("should be a named radio group with one shared name", () => {
    const onChange = jest.fn();
    render(
      <SegmentedControl legend="Pick" name="pick" options={options} value="a" onChange={onChange} />
    );
    const group = screen.getByRole("group", { name: "Pick" });
    const radios = screen.getAllByRole("radio");
    expect(group).toContainElement(radios[0]);
    expect(radios.map((radio) => radio.getAttribute("name"))).toEqual(["pick", "pick"]);
    expect(screen.getByRole("radio", { name: "Alpha" })).toBeChecked();

    fireEvent.click(screen.getByRole("radio", { name: "Beta" }));
    expect(onChange).toHaveBeenCalledWith("b");
  });

  it("should check nothing while the value is unknown", () => {
    render(
      <SegmentedControl
        legend="Pick"
        hideLegend
        name="pick"
        options={options}
        value={null}
        onChange={() => {}}
        size="md"
        className="extra"
      />
    );
    screen.getAllByRole("radio").forEach((radio) => expect(radio).not.toBeChecked());
    expect(screen.getByRole("group", { name: "Pick" })).toHaveClass("extra");
  });
});

describe("ThemeSwitch", () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetThemeForTests();
    installMatchMedia(true);
  });

  it("should render no checked option on the server, where the choice is unknown", () => {
    const html = renderToString(<ThemeSwitch />);
    expect(html).not.toContain("checked");
    expect(html).toContain('name="theme"');
  });

  it("should select system by default and persist an explicit choice", () => {
    render(<ThemeSwitch className="extra" />);
    expect(screen.getByRole("group", { name: "Theme" })).toHaveClass("extra");
    expect(screen.getByRole("radio", { name: "System" })).toBeChecked();

    fireEvent.click(screen.getByRole("radio", { name: "Light" }));
    expect(screen.getByRole("radio", { name: "Light" })).toBeChecked();
    expect(document.documentElement).toHaveAttribute(THEME_ATTRIBUTE, "light");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");

    fireEvent.click(screen.getByRole("radio", { name: "System" }));
    expect(document.documentElement).toHaveAttribute(THEME_ATTRIBUTE, "dark");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
  });

  it("should show a choice stored on an earlier visit", () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, "dark");
    render(<ThemeSwitch />);
    expect(screen.getByRole("radio", { name: "Dark" })).toBeChecked();
  });
});

describe("Disclosure", () => {
  it("should be a native details element, closed by default", () => {
    const { container } = render(
      <Disclosure summary="Constraints" group="faq" className="extra">
        Body text
      </Disclosure>
    );
    const details = container.querySelector("details");
    expect(details).not.toHaveAttribute("open");
    expect(details).toHaveAttribute("name", "faq");
    expect(details).toHaveClass("extra");
    expect(container.querySelector("summary")).toHaveTextContent("Constraints");
    expect(screen.getByText("Body text")).toBeInTheDocument();
  });

  it("should start open when asked", () => {
    const { container } = render(
      <Disclosure summary="Open" defaultOpen>
        Body
      </Disclosure>
    );
    expect(container.querySelector("details")).toHaveAttribute("open");
  });
});

describe("Dialog", () => {
  beforeAll(() => {
    // jsdom has <dialog> but not its modal methods.
    HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
      this.setAttribute("open", "");
    };
    HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
      if (!this.hasAttribute("open")) return;
      this.removeAttribute("open");
      this.dispatchEvent(new Event("close"));
    };
  });

  const Harness = ({ onClose = () => {}, useReturnRef = false }) => {
    const [open, setOpen] = useState(false);
    const returnRef = useRef<HTMLButtonElement>(null);
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>
          Open
        </button>
        <button type="button" ref={returnRef}>
          Elsewhere
        </button>
        <button type="button" onClick={() => setOpen(false)}>
          Force close
        </button>
        <Dialog
          open={open}
          title="Screenshot"
          variant={useReturnRef ? "drawer" : "modal"}
          returnFocusRef={useReturnRef ? returnRef : undefined}
          onClose={() => {
            setOpen(false);
            onClose();
          }}
        >
          <p>Content</p>
        </Dialog>
      </>
    );
  };

  const dialog = () => document.querySelector("dialog") as HTMLDialogElement;

  it("should open as a named dialog and return focus to the opener on close", () => {
    const onClose = jest.fn();
    render(<Harness onClose={onClose} />);
    expect(dialog()).not.toHaveAttribute("open");

    const opener = screen.getByRole("button", { name: "Open" });
    opener.focus();
    fireEvent.click(opener);
    expect(dialog()).toHaveAttribute("open");
    expect(screen.getByRole("dialog", { name: "Screenshot" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(dialog()).not.toHaveAttribute("open");
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(opener).toHaveFocus();
  });

  it("should close on a backdrop click but not on a click inside", () => {
    const onClose = jest.fn();
    render(<Harness onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: "Open" }));

    fireEvent.click(screen.getByText("Content"));
    expect(dialog()).toHaveAttribute("open");

    fireEvent.click(dialog());
    expect(dialog()).not.toHaveAttribute("open");
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("should close when the browser closes it, as on Escape, and honour returnFocusRef", () => {
    const onClose = jest.fn();
    render(<Harness onClose={onClose} useReturnRef />);
    fireEvent.click(screen.getByRole("button", { name: "Open" }));
    act(() => dialog().close());
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Elsewhere" })).toHaveFocus();
  });

  it("should close when its owner sets open to false", () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole("button", { name: "Open" }));
    const forceClose = screen.getByRole("button", { name: "Force close", hidden: true });
    fireEvent.click(forceClose);
    expect(dialog()).not.toHaveAttribute("open");
  });
});

describe("Reveal", () => {
  it("should render visible content with its kind and stagger index", () => {
    render(
      <Reveal kind="rise" index={3} as="li" style={{ color: "red" }} className="extra">
        Item
      </Reveal>
    );
    const item = screen.getByText("Item");
    expect(item.tagName).toBe("LI");
    expect(item).toHaveAttribute("data-reveal", "rise");
    expect(item).toHaveClass("extra");
    expect(item.style.getPropertyValue("--reveal-index")).toBe("3");
    expect(item).toBeVisible();
  });

  it("should default to a div at index 0", () => {
    render(<Reveal kind="enter">Hero</Reveal>);
    const hero = screen.getByText("Hero");
    expect(hero.tagName).toBe("DIV");
    expect(hero.style.getPropertyValue("--reveal-index")).toBe("0");
  });
});

describe("RouteTransition", () => {
  it("should render its children unchanged", () => {
    render(
      <RouteTransition>
        <main>Page</main>
      </RouteTransition>
    );
    expect(screen.getByRole("main")).toHaveTextContent("Page");
  });
});
