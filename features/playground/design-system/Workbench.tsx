"use client";

import { type CSSProperties, useMemo, useState, useSyncExternalStore } from "react";

import { Button } from "components/hairline/Button/Button";
import { Disclosure } from "components/hairline/Disclosure/Disclosure";
import { LiveRegion, useAnnouncer } from "components/hairline/LiveRegion/LiveRegion";
import { SegmentedControl } from "components/hairline/SegmentedControl/SegmentedControl";
import { Select } from "components/hairline/Select/Select";
import { Slider } from "components/hairline/Slider/Slider";
import { Switch } from "components/hairline/Switch/Switch";
import { TextField } from "components/hairline/TextField/TextField";
import { Experiment } from "components/lab/Experiment";
import { COMPONENT_DOCS, componentDoc } from "data/designSystem/components";
import {
  WORKBENCH_A11Y_HEADING,
  WORKBENCH_API_SUMMARY,
  WORKBENCH_CODE_HEADING,
  WORKBENCH_CODE_LABEL,
  WORKBENCH_COMPONENT_LABEL,
  WORKBENCH_CUSTOM_WIDTH,
  WORKBENCH_CUSTOM_WIDTH_LABEL,
  WORKBENCH_DEFAULT_COMPONENT,
  WORKBENCH_DIRECTION_LEGEND,
  WORKBENCH_DIRECTIONS,
  WORKBENCH_EVIDENCE_SOURCE,
  WORKBENCH_MOTION_LEGEND,
  WORKBENCH_MOTIONS,
  WORKBENCH_NO_PROPS,
  WORKBENCH_NOTES,
  WORKBENCH_PARAM,
  WORKBENCH_PREVIEW_LABEL,
  WORKBENCH_PROPS_HEADING,
  WORKBENCH_RESET_ANNOUNCEMENT,
  WORKBENCH_RESET_LABEL,
  WORKBENCH_SUMMARY,
  WORKBENCH_THEME_LEGEND,
  WORKBENCH_THEMES,
  WORKBENCH_TITLE,
  WORKBENCH_VIEWPORT_LEGEND,
  WORKBENCH_VIEWPORTS,
  type WorkbenchDirection,
  type WorkbenchMotion,
  type WorkbenchTheme,
  type WorkbenchViewport,
  workbenchComponentAnnouncement,
  referencePropsCaption,
} from "data/designSystem/lab";
import type { AnyComponentDoc, ControlValue } from "data/designSystem/types";
import styles from "features/playground/design-system/DesignSystem.module.css";
import { ComponentPreview } from "features/playground/design-system/ComponentPreview";
import { CopyCodeButton } from "features/playground/design-system/CopyCodeButton";
import { previewThemeStyle } from "features/playground/design-system/previewTheme";
import { PropsTable } from "features/playground/design-system/PropsTable";
import { generateUsage } from "utils/designSystem/codegen";
import {
  acceptValue,
  type ControlField,
  controlFields,
  initialValues,
} from "utils/designSystem/controls";

const DEFAULT_DOC = componentDoc(WORKBENCH_DEFAULT_COMPONENT)!;

const COMPONENT_OPTIONS = COMPONENT_DOCS.map((doc) => ({ value: doc.id, label: doc.name }));

interface Environment {
  viewport: WorkbenchViewport;
  width: number;
  theme: WorkbenchTheme;
  direction: WorkbenchDirection;
  motion: WorkbenchMotion;
}

const INITIAL_ENVIRONMENT: Environment = {
  viewport: "full",
  width: WORKBENCH_CUSTOM_WIDTH.initial,
  theme: "page",
  direction: "ltr",
  motion: "page",
};

const frameWidth = ({ viewport, width }: Environment): number | null =>
  viewport === "custom"
    ? width
    : (WORKBENCH_VIEWPORTS.find((preset) => preset.value === viewport)?.width ?? null);

interface FieldControlProps {
  field: ControlField;
  value: ControlValue | undefined;
  onChange: (value: unknown) => void;
}

const FieldControl = ({ field, value, onChange }: FieldControlProps) => {
  const { control } = field;
  switch (control.kind) {
    case "boolean":
      return (
        <Switch
          label={field.label}
          checked={value === true}
          onChange={(event) => onChange(event.target.checked)}
        />
      );
    case "select":
      return (
        <Select
          label={field.label}
          size="sm"
          value={value === undefined ? "" : String(value)}
          emptyOption={value === undefined ? "" : undefined}
          options={control.options.map((option) => ({ value: option, label: option }))}
          onChange={(event) => onChange(event.target.value)}
        />
      );
    case "number":
      return (
        <Slider
          label={field.label}
          min={control.min}
          max={control.max}
          step={control.step}
          unit={control.unit}
          value={typeof value === "number" ? value : control.min}
          onChange={onChange}
        />
      );
    case "text":
      return (
        <TextField
          label={field.label}
          size="sm"
          value={value === undefined ? "" : String(value)}
          maxLength={control.maxLength}
          onChange={(event) => onChange(event.target.value)}
        />
      );
  }
};

const DARK_QUERY = "(prefers-color-scheme: dark)";

const subscribeToScheme = (onChange: () => void) => {
  const query = window.matchMedia(DARK_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

/** The system colour scheme, for the preview's System option; the page's own theme may differ. */
const useSystemTheme = () =>
  useSyncExternalStore(
    subscribeToScheme,
    () => (window.matchMedia(DARK_QUERY).matches ? "dark" : "light"),
    () => "dark" as const
  );

const readComponentParam = (): AnyComponentDoc | undefined => {
  const id = new URLSearchParams(window.location.search).get(WORKBENCH_PARAM);
  return id ? componentDoc(id) : undefined;
};

const writeComponentParam = (id: string) => {
  const url = new URL(window.location.href);
  if (id === DEFAULT_DOC.id) url.searchParams.delete(WORKBENCH_PARAM);
  else url.searchParams.set(WORKBENCH_PARAM, id);
  window.history.replaceState(window.history.state, "", url);
};

/** The interactive workbench. The page renders a static version of its starting state. */
const Workbench = () => {
  // The island only renders in the browser, after the page has loaded, so the URL is there to read.
  const [doc, setDoc] = useState<AnyComponentDoc>(() => readComponentParam() ?? DEFAULT_DOC);
  const [values, setValues] = useState(() => initialValues(doc));
  const [environment, setEnvironment] = useState(INITIAL_ENVIRONMENT);
  const [message, announce] = useAnnouncer();

  const fields = useMemo(() => controlFields(doc), [doc]);
  const code = useMemo(() => generateUsage(doc, values), [doc, values]);
  const width = frameWidth(environment);

  const choose = (id: string) => {
    const next = componentDoc(id);
    if (!next) return;
    setDoc(next);
    setValues(initialValues(next));
    writeComponentParam(next.id);
    announce(workbenchComponentAnnouncement(next.name));
  };

  const update = (field: ControlField, value: unknown) =>
    setValues((current) => ({
      ...current,
      [field.name]: acceptValue(field, value, current[field.name]),
    }));

  const setEnv = <K extends keyof Environment>(key: K, value: Environment[K]) =>
    setEnvironment((current) => ({ ...current, [key]: value }));

  const reset = () => {
    setDoc(DEFAULT_DOC);
    setValues(initialValues(DEFAULT_DOC));
    setEnvironment(INITIAL_ENVIRONMENT);
    writeComponentParam(DEFAULT_DOC.id);
    announce(WORKBENCH_RESET_ANNOUNCEMENT);
  };

  const systemTheme = useSystemTheme();
  const theme = environment.theme === "system" ? systemTheme : environment.theme;
  const frameStyle: CSSProperties = {
    ...(theme === "page" ? {} : previewThemeStyle(theme)),
    ...(width ? { inlineSize: `${width}px` } : {}),
  };

  return (
    <Experiment
      id="component-workbench"
      title={WORKBENCH_TITLE}
      evidence="illustrative"
      evidenceSource={WORKBENCH_EVIDENCE_SOURCE}
      summary={WORKBENCH_SUMMARY}
      notes={WORKBENCH_NOTES}
      controls={
        <>
          <Select
            label={WORKBENCH_COMPONENT_LABEL}
            size="sm"
            value={doc.id}
            options={COMPONENT_OPTIONS}
            onChange={(event) => choose(event.target.value)}
            className={styles.componentPicker}
          />
          <SegmentedControl
            legend={WORKBENCH_VIEWPORT_LEGEND}
            name="workbench-viewport"
            size="sm"
            options={WORKBENCH_VIEWPORTS}
            value={environment.viewport}
            onChange={(value) => setEnv("viewport", value)}
          />
          {environment.viewport === "custom" ? (
            <Slider
              label={WORKBENCH_CUSTOM_WIDTH_LABEL}
              min={WORKBENCH_CUSTOM_WIDTH.min}
              max={WORKBENCH_CUSTOM_WIDTH.max}
              step={WORKBENCH_CUSTOM_WIDTH.step}
              unit="px"
              value={environment.width}
              onChange={(value) => setEnv("width", value)}
              className={styles.widthSlider}
            />
          ) : null}
          <SegmentedControl
            legend={WORKBENCH_THEME_LEGEND}
            name="workbench-theme"
            size="sm"
            options={WORKBENCH_THEMES}
            value={environment.theme}
            onChange={(value) => setEnv("theme", value)}
          />
          <SegmentedControl
            legend={WORKBENCH_DIRECTION_LEGEND}
            name="workbench-direction"
            size="sm"
            options={WORKBENCH_DIRECTIONS}
            value={environment.direction}
            onChange={(value) => setEnv("direction", value)}
          />
          <SegmentedControl
            legend={WORKBENCH_MOTION_LEGEND}
            name="workbench-motion"
            size="sm"
            options={WORKBENCH_MOTIONS}
            value={environment.motion}
            onChange={(value) => setEnv("motion", value)}
          />
          <Button size="sm" variant="quiet" onClick={reset}>
            {WORKBENCH_RESET_LABEL}
          </Button>
          <LiveRegion visuallyHidden>{message}</LiveRegion>
        </>
      }
    >
      <div className={styles.bench}>
        <div className={styles.stage}>
          <div
            className={styles.frame}
            role="group"
            aria-label={`${WORKBENCH_PREVIEW_LABEL}: ${doc.name}`}
            data-preview-theme={environment.theme}
            data-motion={environment.motion}
            dir={environment.direction}
            style={frameStyle}
          >
            <ComponentPreview id={doc.id} values={values} />
          </div>
        </div>
        <div className={styles.props} role="group" aria-labelledby="workbench-props-title">
          <h4 id="workbench-props-title" className={styles.panelTitle}>
            {WORKBENCH_PROPS_HEADING}
          </h4>
          {fields.length === 0 ? (
            <p className={styles.mute}>{WORKBENCH_NO_PROPS}</p>
          ) : (
            fields.map((field) => (
              <FieldControl
                key={`${doc.id}-${field.name}`}
                field={field}
                value={values[field.name]}
                onChange={(value) => update(field, value)}
              />
            ))
          )}
        </div>
      </div>
      <div className={styles.code}>
        <div className={styles.codeHead}>
          <h4 className={styles.panelTitle}>{WORKBENCH_CODE_HEADING}</h4>
          <CopyCodeButton name={doc.name} code={code} targetId="workbench-code" />
        </div>
        <pre className={styles.pre} tabIndex={0} role="region" aria-label={WORKBENCH_CODE_LABEL}>
          <code id="workbench-code">{code}</code>
        </pre>
      </div>
      <div className={styles.docs}>
        <div>
          <h4 className={styles.panelTitle}>{WORKBENCH_A11Y_HEADING}</h4>
          <ul className={styles.notesList}>
            {doc.accessibility.map((note, index) => (
              <li key={index}>{note}</li>
            ))}
          </ul>
        </div>
        <Disclosure summary={WORKBENCH_API_SUMMARY}>
          <PropsTable doc={doc} caption={referencePropsCaption(doc.name)} />
        </Disclosure>
      </div>
    </Experiment>
  );
};

export default Workbench;
