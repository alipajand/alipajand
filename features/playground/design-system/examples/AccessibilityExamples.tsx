"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";

import { Button } from "components/hairline/Button/Button";
import { Checkbox } from "components/hairline/Checkbox/Checkbox";
import { Dialog } from "components/hairline/Dialog/Dialog";
import { LiveRegion, useAnnouncer } from "components/hairline/LiveRegion/LiveRegion";
import { Pagination } from "components/hairline/Pagination/Pagination";
import { RadioGroup } from "components/hairline/RadioGroup/RadioGroup";
import { SegmentedControl } from "components/hairline/SegmentedControl/SegmentedControl";
import { Select } from "components/hairline/Select/Select";
import { Slider } from "components/hairline/Slider/Slider";
import { Switch } from "components/hairline/Switch/Switch";
import { Tabs } from "components/hairline/Tabs/Tabs";
import { TextField } from "components/hairline/TextField/TextField";
import { VisuallyHidden } from "components/hairline/VisuallyHidden/VisuallyHidden";
import {
  CONTRAST_LAB_COPY,
  DIALOG_COPY,
  FOCUS_RESTORE_COPY,
  KEYBOARD_COPY,
  LIVE_COPY,
  MOTION_LAB_COPY,
  NAMES_COPY,
  RTL_COPY,
  VALIDATION_COPY,
  WRAPPING_COPY,
} from "data/designSystem/accessibilityLab";
import { EXAMPLE_TABS } from "data/designSystem/examples";
import { formatRatio } from "features/playground/design-system/contrast";
import styles from "features/playground/design-system/examples/Examples.module.css";
import { useReducedMotion } from "utils/motion/reducedMotion";
import {
  contrastRatio,
  CSS_COLOR_TOKENS,
  type PaletteToken,
  THEME_PALETTE,
} from "utils/theme/palette";

/** A readable name for whatever element has focus, for the logs below. */
const describe = (element: Element | null): string => {
  if (!(element instanceof HTMLElement)) return "nothing";
  const labelled = element.id
    ? document.querySelector(`label[for="${CSS.escape(element.id)}"]`)?.textContent
    : null;
  const text = labelled ?? element.getAttribute("aria-label") ?? element.textContent ?? "";
  const role = element.getAttribute("role") ?? element.tagName.toLowerCase();
  return `${text.trim() || "unnamed"} (${role === "input" ? (element as HTMLInputElement).type : role})`;
};

export const KeyboardExample = () => {
  const [log, setLog] = useState<string[]>([]);
  const [choice, setChoice] = useState("one");
  return (
    <div className={styles.split}>
      <div
        className={styles.stack}
        onFocus={(event) => setLog((current) => [...current.slice(-7), describe(event.target)])}
      >
        <a href="#a11y-keyboard">{KEYBOARD_COPY.link}</a>
        <Button size="sm">{KEYBOARD_COPY.button}</Button>
        <RadioGroup
          legend={KEYBOARD_COPY.legend}
          name="keyboard-demo"
          options={KEYBOARD_COPY.options}
          value={choice}
          onChange={setChoice}
          orientation="horizontal"
        />
        <Switch label={KEYBOARD_COPY.switchLabel} />
      </div>
      <div className={styles.log}>
        <h4 className={styles.logTitle}>{KEYBOARD_COPY.logHeading}</h4>
        {log.length === 0 ? (
          <p className={styles.mute}>{KEYBOARD_COPY.logEmpty}</p>
        ) : (
          <ol>
            {log.map((entry, index) => (
              <li key={index}>{entry}</li>
            ))}
          </ol>
        )}
        <Button size="sm" variant="quiet" onClick={() => setLog([])}>
          {KEYBOARD_COPY.clear}
        </Button>
      </div>
    </div>
  );
};

export const FocusRestoreExample = () => {
  const [items, setItems] = useState<readonly string[]>(FOCUS_RESTORE_COPY.items);
  const [message, announce] = useAnnouncer();
  const listRef = useRef<HTMLUListElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const pendingFocus = useRef<number | null>(null);

  useEffect(() => {
    const index = pendingFocus.current;
    if (index === null) return;
    pendingFocus.current = null;
    const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>("button");
    const target = buttons?.[Math.min(index, buttons.length - 1)];
    (target ?? headingRef.current)?.focus();
  }, [items]);

  const remove = (index: number) => {
    const name = items[index];
    pendingFocus.current = index;
    setItems((current) => current.filter((_, position) => position !== index));
    announce(FOCUS_RESTORE_COPY.removed(name));
  };

  return (
    <div className={styles.stack}>
      <h4 ref={headingRef} tabIndex={-1} className={styles.logTitle}>
        {FOCUS_RESTORE_COPY.heading}
      </h4>
      {items.length === 0 ? <p className={styles.mute}>{FOCUS_RESTORE_COPY.empty}</p> : null}
      <ul ref={listRef} className={styles.rows}>
        {items.map((item, index) => (
          <li key={item}>
            <span>{item}</span>
            <Button size="sm" onClick={() => remove(index)}>
              {FOCUS_RESTORE_COPY.remove}
              <VisuallyHidden>{` ${item}`}</VisuallyHidden>
            </Button>
          </li>
        ))}
      </ul>
      <div>
        <Button size="sm" variant="quiet" onClick={() => setItems(FOCUS_RESTORE_COPY.items)}>
          {FOCUS_RESTORE_COPY.reset}
        </Button>
      </div>
      <LiveRegion visuallyHidden>{message}</LiveRegion>
    </div>
  );
};

export const DialogExample = () => {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState(DIALOG_COPY.statusIdle);
  const formRef = useRef<HTMLFormElement>(null);

  // React applies autoFocus when the field mounts, while the dialog is still closed, so the
  // field is focused here instead, after the Dialog's own effect has called showModal().
  useEffect(() => {
    if (open) formRef.current?.querySelector("input")?.focus();
  }, [open]);

  useEffect(() => {
    const onFocus = (event: FocusEvent) => {
      const target = event.target as Element;
      if (target.closest("dialog")) setStatus(DIALOG_COPY.statusOpen(describe(target)));
      else if (target.closest("[data-dialog-opener]")) {
        setStatus((current) =>
          current === DIALOG_COPY.statusIdle
            ? current
            : DIALOG_COPY.statusReturned(describe(target))
        );
      }
    };
    document.addEventListener("focusin", onFocus);
    return () => document.removeEventListener("focusin", onFocus);
  }, []);

  const close = () => setOpen(false);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    close();
  };

  return (
    <div className={styles.stack}>
      <div>
        <Button data-dialog-opener onClick={() => setOpen(true)}>
          {DIALOG_COPY.open}
        </Button>
      </div>
      <p className={styles.status} role="status">
        {status}
      </p>
      <Dialog open={open} onClose={close} title={DIALOG_COPY.title}>
        <form ref={formRef} className={styles.stack} onSubmit={submit}>
          <TextField label={DIALOG_COPY.field} defaultValue={DIALOG_COPY.initial} />
          <div className={styles.actions}>
            <Button type="submit" variant="solid">
              {DIALOG_COPY.save}
            </Button>
            <Button onClick={close}>{DIALOG_COPY.cancel}</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
};

const CopyIcon = () => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
    <path d="M5 1h8v10H5zM3 4H2v11h9v-1" fill="none" stroke="currentColor" />
  </svg>
);

export const NamesExample = () => (
  <div className={styles.tableScroll} role="region" aria-label={NAMES_COPY.caption} tabIndex={0}>
    <table className={styles.table}>
      <caption>
        <VisuallyHidden>{NAMES_COPY.caption}</VisuallyHidden>
      </caption>
      <thead>
        <tr>
          <th scope="col">{NAMES_COPY.headers.control}</th>
          <th scope="col">{NAMES_COPY.headers.name}</th>
          <th scope="col">{NAMES_COPY.headers.source}</th>
        </tr>
      </thead>
      <tbody>
        {NAMES_COPY.rows.map((row) => (
          <tr key={row.kind}>
            <td>
              {row.kind === "label" ? <TextField label={NAMES_COPY.emailLabel} size="sm" /> : null}
              {row.kind === "icon" ? (
                <Button size="sm">
                  <CopyIcon />
                  <VisuallyHidden>{NAMES_COPY.copyHidden}</VisuallyHidden>
                </Button>
              ) : null}
              {row.kind === "context" ? (
                <Button size="sm">
                  {NAMES_COPY.edit}
                  <VisuallyHidden>{NAMES_COPY.editContext}</VisuallyHidden>
                </Button>
              ) : null}
              {row.kind === "group" ? (
                <RadioGroup
                  legend={NAMES_COPY.legend}
                  name="names-demo"
                  options={NAMES_COPY.options}
                  defaultValue="weekly"
                  orientation="horizontal"
                />
              ) : null}
            </td>
            <td>
              <code>{row.name}</code>
            </td>
            <td>{row.source}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

interface ValidationErrors {
  name?: string;
  email?: string;
  terms?: string;
}

const validate = (form: FormData): ValidationErrors => {
  const errors: ValidationErrors = {};
  const name = String(form.get("name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim();
  if (!name) errors.name = VALIDATION_COPY.nameError;
  if (!email) errors.email = VALIDATION_COPY.emailMissing;
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = VALIDATION_COPY.emailInvalid;
  if (!form.get("terms")) errors.terms = VALIDATION_COPY.termsError;
  return errors;
};

export const ValidationExample = () => {
  const [errors, setErrors] = useState<ValidationErrors | null>(null);
  const [sent, setSent] = useState(false);
  const summaryRef = useRef<HTMLDivElement>(null);
  const entries = Object.entries(errors ?? {}) as [keyof ValidationErrors, string][];

  useEffect(() => {
    if (entries.length > 0) summaryRef.current?.focus();
  }, [errors, entries.length]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next = validate(new FormData(event.currentTarget));
    setErrors(next);
    setSent(Object.keys(next).length === 0);
  };

  const reset = () => {
    setErrors(null);
    setSent(false);
  };

  return (
    <form className={styles.stack} noValidate onSubmit={submit} onReset={reset}>
      {entries.length > 0 ? (
        <div
          ref={summaryRef}
          className={styles.summary}
          tabIndex={-1}
          aria-labelledby="validation-summary-title"
        >
          <h4 id="validation-summary-title" className={styles.logTitle}>
            {VALIDATION_COPY.summaryTitle(entries.length)}
          </h4>
          <ul>
            {entries.map(([field, message]) => (
              <li key={field}>
                <a href={`#validation-${field}`}>{message}</a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <TextField
        id="validation-name"
        name="name"
        label={VALIDATION_COPY.name}
        autoComplete="name"
        required
        error={errors?.name}
      />
      <TextField
        id="validation-email"
        name="email"
        type="email"
        label={VALIDATION_COPY.email}
        hint={VALIDATION_COPY.emailHint}
        autoComplete="email"
        required
        error={errors?.email}
      />
      <Checkbox
        id="validation-terms"
        name="terms"
        label={VALIDATION_COPY.terms}
        required
        aria-invalid={errors?.terms ? true : undefined}
        aria-describedby={errors?.terms ? "validation-terms-error" : undefined}
      />
      {errors?.terms ? (
        <p id="validation-terms-error" className={styles.error}>
          {errors.terms}
        </p>
      ) : null}
      <div className={styles.actions}>
        <Button type="submit" variant="solid">
          {VALIDATION_COPY.submit}
        </Button>
        <Button type="reset" variant="quiet">
          {VALIDATION_COPY.reset}
        </Button>
      </div>
      <p className={styles.status} role="status">
        {sent ? VALIDATION_COPY.success : ""}
      </p>
    </form>
  );
};

export const LiveExample = () => {
  const [message, announce] = useAnnouncer();
  const [log, setLog] = useState<string[]>([]);
  return (
    <div className={styles.split}>
      <div className={styles.actions}>
        {LIVE_COPY.actions.map((action) => (
          <Button
            key={action.label}
            size="sm"
            onClick={() => {
              announce(action.message);
              setLog((current) => [...current.slice(-5), action.message]);
            }}
          >
            {action.label}
          </Button>
        ))}
      </div>
      <div className={styles.log}>
        <h4 className={styles.logTitle}>{LIVE_COPY.logHeading}</h4>
        {log.length === 0 ? (
          <p className={styles.mute}>{LIVE_COPY.logEmpty}</p>
        ) : (
          <ol>
            {log.map((entry, index) => (
              <li key={index}>{entry}</li>
            ))}
          </ol>
        )}
        <Button size="sm" variant="quiet" onClick={() => setLog([])}>
          {LIVE_COPY.clear}
        </Button>
      </div>
      <LiveRegion visuallyHidden>{message}</LiveRegion>
    </div>
  );
};

const TOKEN_OPTIONS = (Object.keys(CSS_COLOR_TOKENS) as PaletteToken[]).map((token) => ({
  value: token,
  label: CSS_COLOR_TOKENS[token],
}));

export const ContrastExample = () => {
  const [foreground, setForeground] = useState<PaletteToken>("mute");
  const [background, setBackground] = useState<PaletteToken>("ink");
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  const palette = THEME_PALETTE[theme];
  const ratio = contrastRatio(palette[foreground], palette[background]);
  return (
    <div className={styles.stack}>
      <div className={styles.controls}>
        <Select
          label={CONTRAST_LAB_COPY.foreground}
          size="sm"
          options={TOKEN_OPTIONS}
          value={foreground}
          onChange={(event) => setForeground(event.target.value as PaletteToken)}
        />
        <Select
          label={CONTRAST_LAB_COPY.background}
          size="sm"
          options={TOKEN_OPTIONS}
          value={background}
          onChange={(event) => setBackground(event.target.value as PaletteToken)}
        />
        <SegmentedControl
          legend={CONTRAST_LAB_COPY.theme}
          name="contrast-theme"
          size="sm"
          options={CONTRAST_LAB_COPY.themes}
          value={theme}
          onChange={setTheme}
        />
      </div>
      <p
        className={styles.contrastSample}
        style={{ color: palette[foreground], background: palette[background] }}
      >
        {CONTRAST_LAB_COPY.sample}
      </p>
      <p className={styles.ratio} role="status">
        {CONTRAST_LAB_COPY.ratio}: <strong>{formatRatio(ratio)}</strong>
      </p>
      <ul className={styles.thresholds}>
        {CONTRAST_LAB_COPY.thresholds.map((threshold) => (
          <li key={threshold.label}>
            {threshold.label} ({threshold.minimum}:1):{" "}
            <strong>
              {ratio >= threshold.minimum ? CONTRAST_LAB_COPY.pass : CONTRAST_LAB_COPY.fail}
            </strong>
          </li>
        ))}
      </ul>
    </div>
  );
};

export const MotionExample = () => {
  const reduce = useReducedMotion();
  const [moved, setMoved] = useState(false);
  return (
    <div className={styles.stack}>
      <p>
        {MOTION_LAB_COPY.query}:{" "}
        <code>{reduce ? MOTION_LAB_COPY.reduce : MOTION_LAB_COPY.noPreference}</code>
      </p>
      <div className={styles.track} data-moved={moved}>
        <span className={styles.marker} aria-hidden="true" />
      </div>
      <div>
        <Button size="sm" aria-pressed={moved} onClick={() => setMoved((current) => !current)}>
          {MOTION_LAB_COPY.move}
        </Button>
      </div>
      <p className={styles.mute}>{MOTION_LAB_COPY.explanation(reduce)}</p>
    </div>
  );
};

export const WrappingExample = () => {
  const [width, setWidth] = useState(320);
  return (
    <div className={styles.stack}>
      <Slider
        label={WRAPPING_COPY.width}
        min={160}
        max={560}
        step={8}
        unit="px"
        value={width}
        onChange={setWidth}
        className={styles.narrowSlider}
      />
      <div className={styles.wrapBox} style={{ inlineSize: `${width}px` }}>
        <TextField label={WRAPPING_COPY.label} hint={WRAPPING_COPY.hint} size="sm" />
        <Checkbox label={WRAPPING_COPY.checkbox} />
        <p className={styles.anywhere}>
          <a href="#a11y-wrapping">{WRAPPING_COPY.url}</a>
        </p>
      </div>
    </div>
  );
};

export const RtlExample = () => {
  const [direction, setDirection] = useState<"ltr" | "rtl">("rtl");
  const [page, setPage] = useState(2);
  return (
    <div className={styles.stack}>
      <SegmentedControl
        legend={RTL_COPY.direction}
        name="rtl-direction"
        size="sm"
        options={RTL_COPY.directions}
        value={direction}
        onChange={setDirection}
      />
      <div className={styles.rtlBox} dir={direction}>
        <TextField label={RTL_COPY.field} type="search" size="sm" />
        <Switch label={RTL_COPY.switchLabel} defaultChecked />
        <Tabs
          label={RTL_COPY.tabsLabel}
          size="sm"
          items={EXAMPLE_TABS.map((tab) => ({ ...tab, content: <p>{tab.text}</p> }))}
        />
        <Pagination
          page={page}
          pageCount={5}
          onPageChange={setPage}
          label={RTL_COPY.paginationLabel}
        />
      </div>
    </div>
  );
};
