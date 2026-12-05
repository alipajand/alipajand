import { componentDoc, COMPONENT_DOCS } from "data/designSystem/components";
import type { AnyComponentDoc, Control } from "data/designSystem/types";
import {
  acceptValue,
  componentDefaults,
  type ControlField,
  controlFields,
  controlledProps,
  initialValues,
  variations,
} from "utils/designSystem/controls";

const doc = (id: string): AnyComponentDoc => {
  const found = componentDoc(id);
  if (!found) throw new Error(`No doc for ${id}`);
  return found;
};

const field = (id: string, name: string): ControlField => {
  const found = controlFields(doc(id)).find((entry) => entry.name === name);
  if (!found) throw new Error(`No control ${name} on ${id}`);
  return found;
};

describe("component metadata", () => {
  it("should give every component a unique id and name", () => {
    expect(new Set(COMPONENT_DOCS.map((entry) => entry.id)).size).toBe(COMPONENT_DOCS.length);
    expect(new Set(COMPONENT_DOCS.map((entry) => entry.name)).size).toBe(COMPONENT_DOCS.length);
  });

  it.each(COMPONENT_DOCS.map((entry) => [entry.id, entry] as const))(
    "should document %s with a summary, accessibility notes and props",
    (_, entry) => {
      expect(entry.summary.length).toBeGreaterThan(20);
      expect(entry.accessibility.length).toBeGreaterThan(0);
      expect(entry.props.length).toBeGreaterThan(0);
      expect(entry.importPath).toMatch(/^components\/hairline\//);
    }
  );

  it.each(COMPONENT_DOCS.map((entry) => [entry.id, entry] as const))(
    "should only offer select options and starting values %s accepts",
    (_, entry) => {
      for (const prop of entry.props) {
        const control = prop.control as Control | undefined;
        if (control?.kind !== "select") continue;
        if (prop.defaultValue !== undefined) expect(control.options).toContain(prop.defaultValue);
        if (prop.initial !== undefined) expect(control.options).toContain(prop.initial);
      }
    }
  );
});

describe("controlFields", () => {
  it("should turn documented props into controls of the matching kind", () => {
    const fields = controlFields(doc("button"));
    expect(fields.map((entry) => [entry.name, entry.control.kind])).toEqual([
      ["children", "text"],
      ["variant", "select"],
      ["size", "select"],
      ["disabled", "boolean"],
      ["loading", "boolean"],
      ["block", "boolean"],
      ["loadingLabel", "text"],
    ]);
    expect(fields.every((entry) => entry.source === "prop")).toBe(true);
  });

  it("should add example inputs after the props", () => {
    const fields = controlFields(doc("toast"));
    expect(fields.slice(-3).map((entry) => [entry.name, entry.source])).toEqual([
      ["message", "input"],
      ["tone", "input"],
      ["withAction", "input"],
    ]);
  });

  it("should leave out props that take code, such as callbacks", () => {
    expect(controlFields(doc("dialog")).map((entry) => entry.name)).not.toContain("onClose");
  });
});

describe("initialValues and componentDefaults", () => {
  it("should start from each prop's initial value, else its default", () => {
    expect(initialValues(doc("button"))).toMatchObject({
      children: "Save changes",
      variant: "outline",
      disabled: false,
    });
  });

  it("should list the component's own defaults", () => {
    expect(componentDefaults(doc("button"))).toMatchObject({ variant: "outline", size: "md" });
  });
});

describe("acceptValue", () => {
  it("should clamp numbers into the control's range", () => {
    const delay = field("tooltip", "delay");
    expect(acceptValue(delay, 5000, 300)).toBe(1000);
    expect(acceptValue(delay, -1, 300)).toBe(0);
    expect(acceptValue(delay, Number.NaN, 300)).toBe(300);
  });

  it("should only accept listed options", () => {
    const variant = field("button", "variant");
    expect(acceptValue(variant, "solid", "outline")).toBe("solid");
    expect(acceptValue(variant, "huge", "outline")).toBe("outline");
  });

  it("should keep booleans boolean", () => {
    const disabled = field("button", "disabled");
    expect(acceptValue(disabled, true, false)).toBe(true);
    expect(acceptValue(disabled, "yes", false)).toBe(false);
  });

  it("should clear optional text and keep required text, cut to the maximum length", () => {
    const hint = field("text-field", "hint");
    const label = field("text-field", "label");
    expect(acceptValue(hint, "", "x")).toBeUndefined();
    expect(acceptValue(hint, undefined, "x")).toBeUndefined();
    expect(acceptValue(label, "", "Email")).toBe("");
    expect(acceptValue(label, undefined, "Email")).toBe("Email");
    expect(acceptValue(label, "x".repeat(200), "Email")).toHaveLength(80);
    expect(acceptValue(label, 4, "Email")).toBe("Email");
  });
});

describe("controlledProps", () => {
  it("should pass set props and the children prop, and skip example inputs", () => {
    expect(controlledProps(doc("button"), { children: "Go", variant: "solid" })).toEqual({
      children: "Go",
      variant: "solid",
    });
    expect(controlledProps(doc("toast"), { message: "Saved", placement: "inline" })).toEqual({
      placement: "inline",
    });
  });
});

describe("variations", () => {
  it("should cover every option of every select control", () => {
    for (const entry of COMPONENT_DOCS) {
      const states = variations(entry);
      for (const control of controlFields(entry)) {
        if (control.control.kind !== "select") continue;
        for (const option of control.control.options) {
          expect(states.some((state) => state[control.name] === option)).toBe(true);
        }
      }
    }
  });
});
