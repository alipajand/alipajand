"use client";

import { type ReactNode, useState } from "react";

import {
  Badge,
  type BadgeProps,
  EvidenceBadge,
  type EvidenceBadgeProps,
} from "components/hairline/Badge/Badge";
import { Button, type ButtonProps } from "components/hairline/Button/Button";
import { Checkbox, type CheckboxProps } from "components/hairline/Checkbox/Checkbox";
import { DataTable, type DataTableProps } from "components/hairline/DataTable/DataTable";
import { Dialog, type DialogProps } from "components/hairline/Dialog/Dialog";
import { Disclosure, type DisclosureProps } from "components/hairline/Disclosure/Disclosure";
import { Pagination, type PaginationProps } from "components/hairline/Pagination/Pagination";
import { Popover, type PopoverProps } from "components/hairline/Popover/Popover";
import { Progress, type ProgressProps } from "components/hairline/Progress/Progress";
import { RadioGroup, type RadioGroupProps } from "components/hairline/RadioGroup/RadioGroup";
import {
  SegmentedControl,
  type SegmentedControlProps,
} from "components/hairline/SegmentedControl/SegmentedControl";
import { Select, type SelectProps } from "components/hairline/Select/Select";
import { Skeleton, type SkeletonProps } from "components/hairline/Skeleton/Skeleton";
import { Slider, type SliderProps } from "components/hairline/Slider/Slider";
import {
  EmptyState,
  type EmptyStateProps,
  ErrorState,
  type ErrorStateProps,
} from "components/hairline/StatePanel/StatePanel";
import { Switch, type SwitchProps } from "components/hairline/Switch/Switch";
import { Tabs, type TabsProps } from "components/hairline/Tabs/Tabs";
import { TextField, type TextFieldProps } from "components/hairline/TextField/TextField";
import {
  ToastRegion,
  type ToastRegionProps,
  type ToastTone,
  useToasts,
} from "components/hairline/Toast/Toast";
import { Tooltip, type TooltipProps } from "components/hairline/Tooltip/Tooltip";
import { componentDoc } from "data/designSystem/components";
import {
  EXAMPLE_DIGEST_OPTIONS,
  EXAMPLE_SEGMENTS,
  EXAMPLE_SERVICE_COLUMNS,
  EXAMPLE_SERVICES,
  EXAMPLE_TABS,
  EXAMPLE_TIME_ZONES,
  type ExampleService,
} from "data/designSystem/examples";
import type { ControlValues } from "data/designSystem/types";
import { controlledProps } from "utils/designSystem/controls";

// Each preview passes the controlled props through unchanged, so what renders is what the
// generated code says. The casts are safe because each doc is type-checked against its
// component's props.
type Props = object;

type View = (typeof EXAMPLE_SEGMENTS)[number]["value"];
type SegmentedProps = SegmentedControlProps<View>;
type DigestProps = RadioGroupProps<(typeof EXAMPLE_DIGEST_OPTIONS)[number]["value"]>;
type TabValue = (typeof EXAMPLE_TABS)[number]["value"];

const TAB_ITEMS = EXAMPLE_TABS.map((tab) => ({ ...tab, content: <p>{tab.text}</p> }));

const DialogPreview = ({ props }: { props: Props }) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open</Button>
      <Dialog {...(props as DialogProps)} open={open} onClose={() => setOpen(false)}>
        <p>Archiving hides the project from the dashboard. You can restore it later.</p>
      </Dialog>
    </>
  );
};

const SegmentedPreview = ({ props }: { props: Props }) => {
  const [view, setView] = useState<View>("list");
  return (
    <SegmentedControl
      {...(props as SegmentedProps)}
      options={EXAMPLE_SEGMENTS}
      value={view}
      onChange={setView}
    />
  );
};

const PaginationPreview = ({ props }: { props: Props }) => {
  const [page, setPage] = useState(1);
  return <Pagination {...(props as PaginationProps)} page={page} onPageChange={setPage} />;
};

const ToastPreview = ({ props, values }: { props: Props; values: ControlValues }) => {
  const { toasts, push, dismiss } = useToasts();
  const notify = () =>
    push({
      message: String(values.message ?? ""),
      tone: (values.tone ?? "info") as ToastTone,
      ...(values.withAction ? { action: { label: "Undo", onAction: () => {} } } : {}),
    });
  return (
    <>
      <Button onClick={notify}>Show toast</Button>
      <ToastRegion {...(props as ToastRegionProps)} toasts={toasts} onDismiss={dismiss} />
    </>
  );
};

const render = (id: string, props: Props, values: ControlValues): ReactNode => {
  switch (id) {
    case "button":
      return <Button {...(props as ButtonProps)} />;
    case "text-field":
      return <TextField {...(props as TextFieldProps)} />;
    case "select":
      return <Select {...(props as SelectProps)} options={EXAMPLE_TIME_ZONES} />;
    case "checkbox":
      return <Checkbox {...(props as CheckboxProps)} />;
    case "radio-group":
      return <RadioGroup {...(props as DigestProps)} options={EXAMPLE_DIGEST_OPTIONS} />;
    case "switch":
      return <Switch {...(props as SwitchProps)} />;
    case "slider":
      return <Slider {...(props as SliderProps)} />;
    case "segmented-control":
      return <SegmentedPreview props={props} />;
    case "tabs":
      return <Tabs {...(props as TabsProps<TabValue>)} items={TAB_ITEMS} />;
    case "disclosure":
      return <Disclosure {...(props as DisclosureProps)} />;
    case "dialog":
      return <DialogPreview props={props} />;
    case "tooltip":
      return (
        <Tooltip {...(props as TooltipProps)}>
          <Button>Copy</Button>
        </Tooltip>
      );
    case "popover":
      return <Popover {...(props as PopoverProps)} />;
    case "badge":
      return <Badge {...(props as BadgeProps)} />;
    case "evidence-badge":
      return <EvidenceBadge {...(props as EvidenceBadgeProps)} />;
    case "toast":
      return <ToastPreview props={props} values={values} />;
    case "progress":
      return <Progress {...(props as ProgressProps)} />;
    case "skeleton":
      return <Skeleton {...(props as SkeletonProps)} />;
    case "empty-state":
      return (
        <EmptyState
          {...(props as EmptyStateProps)}
          action={<Button size="sm">Clear filters</Button>}
        />
      );
    case "error-state":
      return (
        <ErrorState {...(props as ErrorStateProps)} action={<Button size="sm">Try again</Button>} />
      );
    case "data-table":
      return (
        <DataTable
          {...(props as DataTableProps<ExampleService>)}
          columns={EXAMPLE_SERVICE_COLUMNS}
          rows={EXAMPLE_SERVICES}
          rowKey="name"
        />
      );
    case "pagination":
      return <PaginationPreview props={props} />;
    default:
      return null;
  }
};

interface ComponentPreviewProps {
  id: string;
  values: ControlValues;
}

/**
 * Renders a catalog component with a set of control values. It remounts when the values change,
 * so props that only seed state, such as defaultChecked, take effect the way they would on a
 * fresh render.
 */
export const ComponentPreview = ({ id, values }: ComponentPreviewProps) => {
  const doc = componentDoc(id);
  if (!doc) return null;
  const props = controlledProps(doc, values);
  return <div key={JSON.stringify(values)}>{render(id, props, values)}</div>;
};
