import { readFileSync } from "node:fs";
import { join } from "node:path";

import { act, fireEvent, render, screen, within } from "@testing-library/react";

import { COMPONENT_DOCS, componentDoc } from "data/designSystem/components";
import { WORKBENCH_CODE_LABEL, WORKBENCH_RESET_LABEL } from "data/designSystem/lab";
import type { ControlValues } from "data/designSystem/types";
import { ComponentPreview } from "features/playground/design-system/ComponentPreview";
import { CopyCodeButton } from "features/playground/design-system/CopyCodeButton";
import {
  PREVIEW_TOKEN_ALIASES,
  previewThemeStyle,
} from "features/playground/design-system/previewTheme";
import Workbench from "features/playground/design-system/Workbench";
import { initialValues } from "utils/designSystem/controls";
import { installMatchMedia, installObservers } from "utils/motion/testEnvironment";
import { CSS_COLOR_TOKENS, THEME_PALETTE } from "utils/theme/palette";

beforeEach(() => {
  installMatchMedia(false);
  installObservers();
  window.history.replaceState(null, "", "/playground/design-system");
});

/** useId values differ between renders; the markup around them must not. */
const normalise = (html: string) => html.replace(/_r_[0-9a-z]+_/g, "ID");

const markup = (id: string, values: ControlValues) => {
  const { container, unmount } = render(<ComponentPreview id={id} values={values} />);
  const html = normalise(container.innerHTML);
  unmount();
  return html;
};

describe("ComponentPreview", () => {
  it.each(COMPONENT_DOCS.map((doc) => [doc.id]))("should render %s", (id) => {
    const { container } = render(
      <ComponentPreview id={id} values={initialValues(componentDoc(id)!)} />
    );
    expect(container.firstElementChild?.childElementCount).toBeGreaterThan(0);
  });

  it("should render nothing for an unknown id", () => {
    const { container } = render(<ComponentPreview id="missing" values={{}} />);
    expect(container).toBeEmptyDOMElement();
  });

  // The generated code leaves out props equal to the default, so passing the default must
  // render exactly what leaving it out renders.
  it.each(COMPONENT_DOCS.map((doc) => [doc.id, doc] as const))(
    "should render %s the same with its defaults passed or left out",
    (id, doc) => {
      const withDefaults: Record<string, ControlValues[string]> = { ...initialValues(doc) };
      const withoutDefaults = { ...withDefaults };
      for (const prop of doc.props) {
        if (prop.control && prop.defaultValue !== undefined) {
          withDefaults[prop.name] = prop.defaultValue as ControlValues[string];
          withoutDefaults[prop.name] = undefined;
        }
      }
      expect(markup(id, withDefaults)).toBe(markup(id, withoutDefaults));
    }
  );

  it("should pass control values straight to the component", () => {
    render(
      <ComponentPreview
        id="button"
        values={{ children: "Publish", variant: "solid", disabled: true }}
      />
    );
    expect(screen.getByRole("button", { name: "Publish" })).toHaveAttribute(
      "aria-disabled",
      "true"
    );
  });

  it("should open the dialog preview and push a toast in the toast preview", () => {
    render(
      <>
        <ComponentPreview id="dialog" values={initialValues(componentDoc("dialog")!)} />
        <ComponentPreview
          id="toast"
          values={{ ...initialValues(componentDoc("toast")!), withAction: true }}
        />
      </>
    );
    HTMLDialogElement.prototype.showModal = jest.fn(function (this: HTMLDialogElement) {
      this.open = true;
    });
    fireEvent.click(screen.getByRole("button", { name: "Open" }));
    expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Show toast" }));
    expect(screen.getByText("Settings saved")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Undo" })).toBeInTheDocument();
  });

  it("should move pages and switch segments in their previews", () => {
    render(
      <>
        <ComponentPreview id="pagination" values={initialValues(componentDoc("pagination")!)} />
        <ComponentPreview
          id="segmented-control"
          values={initialValues(componentDoc("segmented-control")!)}
        />
      </>
    );
    fireEvent.click(screen.getByRole("button", { name: "Page 2" }));
    expect(screen.getByRole("button", { name: "Page 2" })).toHaveAttribute("aria-current", "page");
    fireEvent.click(screen.getByRole("radio", { name: "Board" }));
    expect(screen.getByRole("radio", { name: "Board" })).toBeChecked();
  });
});

describe("previewThemeStyle", () => {
  const css = readFileSync(join(process.cwd(), "app/globals.css"), "utf8");
  const root = css.slice(css.indexOf(":root {"), css.indexOf("color-scheme: light dark;"));

  it("should match every :root alias of a colour token in globals.css", () => {
    const declared = Object.fromEntries(
      [...root.matchAll(/(--[a-z0-9-]+):\s*var\((--color-[a-z0-9-]+)\);/g)].map((match) => [
        match[1],
        match[2],
      ])
    );
    expect(declared).toEqual(PREVIEW_TOKEN_ALIASES);
  });

  it("should declare every colour token for the chosen theme", () => {
    const style = previewThemeStyle("light") as Record<string, string>;
    expect(style.colorScheme).toBe("light");
    expect(style[CSS_COLOR_TOKENS.ink]).toBe(THEME_PALETTE.light.ink);
    expect(style["--chart-cat-1"]).toBe(THEME_PALETTE.light.line);
    expect(style["--tone-fg"]).toBe("var(--color-line)");
  });
});

describe("Workbench", () => {
  const frame = () => screen.getByRole("group", { name: /^Preview:/ });
  const code = () => screen.getByRole("region", { name: WORKBENCH_CODE_LABEL });
  const controls = () => screen.getByRole("group", { name: "Component workbench: Controls" });

  it("should start on the button with its usage code", () => {
    render(<Workbench />);
    expect(frame()).toHaveAccessibleName("Preview: Button");
    expect(within(frame()).getByRole("button", { name: "Save changes" })).toBeInTheDocument();
    expect(code()).toHaveTextContent("return <Button>Save changes</Button>;");
  });

  it("should open on the component named in the URL", () => {
    window.history.replaceState(null, "", "/playground/design-system?component=switch");
    render(<Workbench />);
    expect(frame()).toHaveAccessibleName("Preview: Switch");
  });

  it("should switch components, update the URL and announce the change", () => {
    jest.useFakeTimers();
    render(<Workbench />);
    fireEvent.change(within(controls()).getByRole("combobox", { name: "Component" }), {
      target: { value: "checkbox" },
    });
    expect(frame()).toHaveAccessibleName("Preview: Checkbox");
    expect(window.location.search).toBe("?component=checkbox");
    act(() => {
      jest.advanceTimersByTime(100);
    });
    expect(screen.getByText("Showing Checkbox.")).toBeInTheDocument();
    jest.useRealTimers();
  });

  it("should regenerate the code from the props controls", () => {
    render(<Workbench />);
    const props = screen.getByRole("group", { name: "Props" });
    fireEvent.change(within(props).getByRole("combobox", { name: "variant" }), {
      target: { value: "solid" },
    });
    fireEvent.click(within(props).getByRole("switch", { name: "disabled" }));
    fireEvent.change(within(props).getByRole("textbox", { name: "children" }), {
      target: { value: "Publish" },
    });
    expect(code()).toHaveTextContent('<Button variant="solid" disabled>Publish</Button>');
    expect(within(frame()).getByRole("button", { name: "Publish" })).toHaveAttribute(
      "aria-disabled",
      "true"
    );
  });

  it("should drive number controls with a slider", () => {
    window.history.replaceState(null, "", "/playground/design-system?component=tooltip");
    render(<Workbench />);
    const props = screen.getByRole("group", { name: "Props" });
    fireEvent.change(within(props).getByRole("slider", { name: "delay" }), {
      target: { value: "600" },
    });
    expect(code()).toHaveTextContent("delay={600}");
  });

  it("should scope theme, direction, motion and width to the preview", () => {
    render(<Workbench />);
    fireEvent.click(within(controls()).getByRole("radio", { name: "Light" }));
    fireEvent.click(within(controls()).getByRole("radio", { name: "RTL" }));
    fireEvent.click(within(controls()).getByRole("radio", { name: "Reduce" }));
    fireEvent.click(within(controls()).getByRole("radio", { name: "375" }));
    expect(frame().style.getPropertyValue("--color-ink")).toBe(THEME_PALETTE.light.ink);
    expect(frame()).toHaveAttribute("dir", "rtl");
    expect(frame()).toHaveAttribute("data-motion", "reduce");
    expect(frame().style.inlineSize).toBe("375px");
    expect(document.documentElement).not.toHaveAttribute("dir", "rtl");
  });

  it("should follow the system scheme for System and offer a custom width", () => {
    const media = installMatchMedia(true);
    render(<Workbench />);
    fireEvent.click(within(controls()).getByRole("radio", { name: "System" }));
    expect(frame().style.getPropertyValue("--color-ink")).toBe(THEME_PALETTE.dark.ink);
    act(() => media.setMatches(false));
    expect(frame().style.getPropertyValue("--color-ink")).toBe(THEME_PALETTE.light.ink);
    fireEvent.click(within(controls()).getByRole("radio", { name: "Custom" }));
    fireEvent.change(within(controls()).getByRole("slider", { name: "Custom width" }), {
      target: { value: "640" },
    });
    expect(frame().style.inlineSize).toBe("640px");
  });

  it("should reset the component, props and environment", () => {
    render(<Workbench />);
    fireEvent.change(within(controls()).getByRole("combobox", { name: "Component" }), {
      target: { value: "badge" },
    });
    fireEvent.click(within(controls()).getByRole("radio", { name: "Dark" }));
    fireEvent.click(screen.getByRole("button", { name: WORKBENCH_RESET_LABEL }));
    expect(frame()).toHaveAccessibleName("Preview: Button");
    expect(frame().style.getPropertyValue("--color-ink")).toBe("");
    const theme = within(controls()).getByRole("group", { name: "Theme" });
    expect(within(theme).getByRole("radio", { name: "Page" })).toBeChecked();
    expect(window.location.search).toBe("");
  });
});

describe("CopyCodeButton", () => {
  afterEach(() => {
    jest.useRealTimers();
    Object.assign(navigator, { clipboard: undefined });
  });

  it("should copy the code and announce it", async () => {
    jest.useFakeTimers();
    const writeText = jest.fn(() => Promise.resolve());
    Object.assign(navigator, { clipboard: { writeText } });
    render(<CopyCodeButton name="Button" code="<Button />" targetId="code" />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Copy code" }));
    });
    expect(writeText).toHaveBeenCalledWith("<Button />");
    expect(screen.getByRole("button", { name: "Copied" })).toBeInTheDocument();
    act(() => {
      jest.advanceTimersByTime(100);
    });
    expect(screen.getByRole("status")).toHaveTextContent("Button usage code copied");
    act(() => {
      jest.advanceTimersByTime(2000);
    });
    expect(screen.getByRole("button", { name: "Copy code" })).toBeInTheDocument();
  });

  it("should select the code when the clipboard is missing or refused", async () => {
    render(
      <>
        <pre>
          <code id="code">{"<Button />"}</code>
        </pre>
        <CopyCodeButton name="Button" code="<Button />" targetId="code" />
      </>
    );
    fireEvent.click(screen.getByRole("button", { name: "Copy code" }));
    expect(window.getSelection()?.toString()).toBe("<Button />");
    expect(screen.getByRole("button", { name: "Selected" })).toBeInTheDocument();

    Object.assign(navigator, { clipboard: { writeText: () => Promise.reject(new Error("no")) } });
    window.getSelection()?.removeAllRanges();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Selected" }));
    });
    expect(window.getSelection()?.toString()).toBe("<Button />");
  });
});
