import { fireEvent, render, screen } from "@testing-library/react";
import { createRef, useState } from "react";

import { Checkbox } from "components/hairline/Checkbox/Checkbox";
import { RadioGroup } from "components/hairline/RadioGroup/RadioGroup";
import { Select } from "components/hairline/Select/Select";
import { Slider } from "components/hairline/Slider/Slider";
import { Switch } from "components/hairline/Switch/Switch";
import { TextArea, TextField } from "components/hairline/TextField/TextField";
import { FIELD_OPTIONAL_MARKER, FIELD_REQUIRED_MARKER } from "data/pageChrome";

describe("TextField", () => {
  it("should name the input by its label and describe it with the hint", () => {
    render(<TextField label="Email" hint="Use the address you check most" type="email" />);
    const input = screen.getByRole("textbox", { name: "Email" });
    expect(input).toHaveAttribute("type", "email");
    expect(input).toHaveAccessibleDescription("Use the address you check most");
    expect(input).not.toHaveAttribute("aria-invalid");
  });

  it("should mark an error invalid and read it after the hint", () => {
    render(<TextField label="Email" hint="Work address" error="Enter a valid email" />);
    const input = screen.getByRole("textbox", { name: "Email" });
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Work address Enter a valid email");
  });

  it("should spell out required and optional in the label", () => {
    render(
      <>
        <TextField label="Name" required />
        <TextField label="Company" showOptional />
      </>
    );
    expect(screen.getByRole("textbox", { name: `Name ${FIELD_REQUIRED_MARKER}` })).toBeRequired();
    expect(
      screen.getByRole("textbox", { name: `Company ${FIELD_OPTIONAL_MARKER}` })
    ).not.toBeRequired();
  });

  it("should keep a caller's description and forward the ref", () => {
    const ref = createRef<HTMLInputElement>();
    render(
      <>
        <p id="extra">Counted in characters</p>
        <TextField ref={ref} label="Title" hint="Short" aria-describedby="extra" id="title" />
      </>
    );
    expect(ref.current).toBe(screen.getByRole("textbox", { name: "Title" }));
    expect(ref.current).toHaveAttribute("aria-describedby", "title-hint extra");
  });

  it("should hide the label visually but keep the name", () => {
    render(<TextField label="Search" hideLabel type="search" />);
    expect(screen.getByRole("searchbox", { name: "Search" })).toBeInTheDocument();
  });

  it("should offer a multi-line sibling with the same wiring", () => {
    render(<TextArea label="Message" error="Too short" rows={4} />);
    const area = screen.getByRole("textbox", { name: "Message" });
    expect(area.tagName).toBe("TEXTAREA");
    expect(area).toHaveAttribute("aria-invalid", "true");
    expect(area).toHaveAccessibleDescription("Too short");
  });
});

describe("Select", () => {
  const options = [
    { value: "utc", label: "UTC" },
    { value: "est", label: "Eastern" },
  ];

  it("should render a native select with an optional empty choice", () => {
    render(<Select label="Time zone" options={options} emptyOption="Choose one" />);
    const select = screen.getByRole("combobox", { name: "Time zone" });
    expect(select.tagName).toBe("SELECT");
    expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual([
      "Choose one",
      "UTC",
      "Eastern",
    ]);
  });

  it("should report changes when controlled", () => {
    const onChange = jest.fn();
    render(
      <Select
        label="Time zone"
        options={options}
        value="utc"
        onChange={onChange}
        error="Pick one"
      />
    );
    const select = screen.getByRole("combobox", { name: "Time zone" });
    expect(select).toHaveAttribute("aria-invalid", "true");
    fireEvent.change(select, { target: { value: "est" } });
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});

describe("Checkbox", () => {
  it("should toggle from its label and describe itself", () => {
    render(<Checkbox label="Send a copy" description="To the address above" />);
    const box = screen.getByRole("checkbox", { name: "Send a copy" });
    expect(box).toHaveAccessibleDescription("To the address above");
    fireEvent.click(screen.getByText("Send a copy"));
    expect(box).toBeChecked();
  });

  it("should stay controlled", () => {
    const onChange = jest.fn();
    render(<Checkbox label="Agree" checked={false} onChange={onChange} />);
    fireEvent.click(screen.getByRole("checkbox", { name: "Agree" }));
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});

describe("Switch", () => {
  it("should expose a switch that reports its state", () => {
    render(<Switch label="Email notifications" description="One message a week" defaultChecked />);
    const control = screen.getByRole("switch", { name: "Email notifications" });
    expect(control).toBeChecked();
    expect(control).toHaveAccessibleDescription("One message a week");
    fireEvent.click(control);
    expect(control).not.toBeChecked();
  });
});

describe("RadioGroup", () => {
  const options = [
    { value: "daily", label: "Daily" },
    { value: "weekly", label: "Weekly", description: "Mondays" },
    { value: "never", label: "Never", disabled: true },
  ] as const;

  it("should group radios under the legend and work uncontrolled", () => {
    render(<RadioGroup legend="Digest" name="digest" options={options} defaultValue="weekly" />);
    const group = screen.getByRole("group", { name: "Digest" });
    expect(group.tagName).toBe("FIELDSET");
    expect(screen.getByRole("radio", { name: "Weekly" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Weekly" })).toHaveAccessibleDescription("Mondays");
    expect(screen.getByRole("radio", { name: "Never" })).toBeDisabled();
    fireEvent.click(screen.getByRole("radio", { name: "Daily" }));
    expect(screen.getByRole("radio", { name: "Daily" })).toBeChecked();
  });

  it("should call onChange with the typed value when controlled", () => {
    const Harness = () => {
      const [value, setValue] = useState<"daily" | "weekly" | "never">("daily");
      return (
        <>
          <RadioGroup
            legend="Digest"
            name="d"
            options={options}
            value={value}
            onChange={setValue}
          />
          <output>{value}</output>
        </>
      );
    };
    render(<Harness />);
    fireEvent.click(screen.getByRole("radio", { name: "Weekly" }));
    expect(screen.getByRole("status")).toHaveTextContent("weekly");
  });

  it("should describe the group with its hint and error", () => {
    render(
      <RadioGroup
        legend="Digest"
        name="e"
        options={options}
        hint="Change it any time"
        error="Choose one"
      />
    );
    expect(screen.getByRole("group", { name: "Digest" })).toHaveAccessibleDescription(
      "Change it any time Choose one"
    );
  });
});

describe("Slider", () => {
  it("should show its value and read the unit", () => {
    render(<Slider label="Width" min={320} max={1440} step={10} defaultValue={768} unit="px" />);
    const slider = screen.getByRole("slider", { name: "Width" });
    expect(slider).toHaveValue("768");
    expect(slider).toHaveAttribute("aria-valuetext", "768px");
    fireEvent.change(slider, { target: { value: "1000" } });
    expect(screen.getByText("1000px")).toBeInTheDocument();
  });

  it("should follow a controlled value", () => {
    const onChange = jest.fn();
    const { rerender } = render(<Slider label="Volume" value={10} onChange={onChange} />);
    fireEvent.change(screen.getByRole("slider"), { target: { value: "40" } });
    expect(onChange).toHaveBeenCalledWith(40);
    expect(screen.getByRole("slider")).toHaveValue("10");
    rerender(<Slider label="Volume" value={40} onChange={onChange} />);
    expect(screen.getByRole("slider")).toHaveValue("40");
  });
});
