import { componentDoc, COMPONENT_DOCS } from "data/designSystem/components";
import type { AnyComponentDoc } from "data/designSystem/types";
import {
  formatAttribute,
  formatLiteral,
  formatText,
  generateUsage,
} from "utils/designSystem/codegen";
import { AWKWARD_TEXT, initialValues } from "utils/designSystem/controls";

const doc = (id: string): AnyComponentDoc => {
  const found = componentDoc(id);
  if (!found) throw new Error(`No doc for ${id}`);
  return found;
};

describe("formatAttribute", () => {
  it("should leave out a value equal to the default or missing", () => {
    expect(formatAttribute("size", "md", "md")).toBeNull();
    expect(formatAttribute("hint", undefined)).toBeNull();
  });

  it("should write true as a bare attribute and false as an expression", () => {
    expect(formatAttribute("disabled", true, false)).toBe("disabled");
    expect(formatAttribute("open", false, true)).toBe("open={false}");
  });

  it("should quote plain strings and use an expression for anything JSX would misread", () => {
    expect(formatAttribute("label", "Email")).toBe('label="Email"');
    expect(formatAttribute("label", 'Say "hi"')).toBe('label={"Say \\"hi\\""}');
    expect(formatAttribute("label", "{x}")).toBe('label={"{x}"}');
  });

  it("should write numbers as expressions", () => {
    expect(formatAttribute("delay", 150, 300)).toBe("delay={150}");
  });
});

describe("formatText", () => {
  it("should keep safe text as it is", () => {
    expect(formatText("Save changes")).toBe("Save changes");
  });

  it("should use a string expression for empty, padded or markup-like text", () => {
    expect(formatText("")).toBe('{""}');
    expect(formatText(" padded ")).toBe('{" padded "}');
    expect(formatText("<b>")).toBe('{"<b>"}');
  });
});

describe("formatLiteral", () => {
  it("should write one record per line with bare keys where possible", () => {
    expect(formatLiteral([{ value: "a", label: "A", "data-x": 1 }])).toBe(
      '[\n  { value: "a", label: "A", "data-x": 1 },\n]'
    );
  });
});

describe("generateUsage", () => {
  it("should write a complete module for the starting state", () => {
    expect(generateUsage(doc("button"), initialValues(doc("button")))).toBe(
      [
        'import { Button } from "components/hairline/Button/Button";',
        "",
        "export function ButtonExample() {",
        "  return <Button>Save changes</Button>;",
        "}",
        "",
      ].join("\n")
    );
  });

  it("should only write props that differ from the defaults", () => {
    const values = { ...initialValues(doc("button")), variant: "solid", size: "sm" };
    const code = generateUsage(doc("button"), values);
    expect(code).toContain('<Button variant="solid" size="sm">Save changes</Button>');
    expect(code).not.toContain("disabled");
  });

  it("should break long elements over several lines", () => {
    const code = generateUsage(doc("text-field"), {
      ...initialValues(doc("text-field")),
      error: "Enter an email address like name@example.com",
    });
    expect(code).toMatch(/<TextField\n\s+label="Email"\n/);
    expect(code).toMatch(/\n\s+\/>\n/);
  });

  it("should escape awkward text in attributes and children", () => {
    const code = generateUsage(doc("button"), {
      ...initialValues(doc("button")),
      children: AWKWARD_TEXT,
    });
    expect(code).toContain(`{${JSON.stringify(AWKWARD_TEXT)}}`);
  });

  it("should sort imports, external modules first", () => {
    const code = generateUsage(doc("dialog"), initialValues(doc("dialog")));
    expect(code.split("\n").slice(0, 4)).toEqual([
      'import { useState } from "react";',
      "",
      'import { Button } from "components/hairline/Button/Button";',
      'import { Dialog } from "components/hairline/Dialog/Dialog";',
    ]);
  });

  it("should write string expressions in fixed props as plain attributes", () => {
    expect(generateUsage(doc("data-table"), initialValues(doc("data-table")))).toContain(
      'rowKey="name"'
    );
  });

  it("should export a component named after every documented component", () => {
    for (const entry of COMPONENT_DOCS) {
      expect(generateUsage(entry, initialValues(entry))).toContain(
        `export function ${entry.name}Example() {`
      );
    }
  });
});
