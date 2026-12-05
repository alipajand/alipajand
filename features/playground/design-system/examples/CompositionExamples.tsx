"use client";

import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";

import { Button } from "components/hairline/Button/Button";
import { DataTable, type DataTableColumn } from "components/hairline/DataTable/DataTable";
import { sortRows, type SortState } from "components/hairline/DataTable/sortRows";
import { Dialog } from "components/hairline/Dialog/Dialog";
import { LiveRegion, useAnnouncer } from "components/hairline/LiveRegion/LiveRegion";
import { Pagination } from "components/hairline/Pagination/Pagination";
import { Progress } from "components/hairline/Progress/Progress";
import { RadioGroup } from "components/hairline/RadioGroup/RadioGroup";
import { Select } from "components/hairline/Select/Select";
import { Skeleton } from "components/hairline/Skeleton/Skeleton";
import { EmptyState, ErrorState } from "components/hairline/StatePanel/StatePanel";
import { Switch } from "components/hairline/Switch/Switch";
import { TextField } from "components/hairline/TextField/TextField";
import { ToastRegion, type ToastTone, useToasts } from "components/hairline/Toast/Toast";
import {
  CONFIRM_COPY,
  DASHBOARD_COPY,
  NOTIFICATION_COPY,
  SEARCH_COPY,
  SETTINGS_COPY,
  TABLE_COPY,
} from "data/designSystem/compositions";
import {
  EXAMPLE_DEPLOYS,
  EXAMPLE_DIGEST_OPTIONS,
  EXAMPLE_SERVICE_COLUMNS,
  EXAMPLE_SERVICES,
  EXAMPLE_TIME_ZONES,
  type ExampleDeploy,
} from "data/designSystem/examples";
import styles from "features/playground/design-system/examples/Examples.module.css";

const SAVE_DELAY_MS = 900;
const COUNT_DELAY_MS = 500;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const SettingsComposition = () => {
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({});
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [failNext, setFailNext] = useState(false);
  const { toasts, push, dismiss } = useToasts();
  const timer = useRef(0);
  const errorRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const focusInvalid = useRef(false);

  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (!focusInvalid.current) return;
    focusInvalid.current = false;
    formRef.current?.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
  }, [errors]);
  useEffect(() => {
    if (failed) errorRef.current?.focus();
  }, [failed]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    const form = new FormData(event.currentTarget);
    const next: typeof errors = {};
    if (!String(form.get("name") ?? "").trim()) next.name = SETTINGS_COPY.nameError;
    if (!EMAIL_PATTERN.test(String(form.get("email") ?? "").trim())) {
      next.email = SETTINGS_COPY.emailError;
    }
    setErrors(next);
    if (Object.keys(next).length > 0) {
      focusInvalid.current = true;
      return;
    }
    setFailed(false);
    setSaving(true);
    const willFail = failNext;
    timer.current = window.setTimeout(() => {
      setSaving(false);
      if (willFail) {
        setFailed(true);
        setFailNext(false);
      } else {
        push({ message: SETTINGS_COPY.saved, tone: "success" });
      }
    }, SAVE_DELAY_MS);
  };

  return (
    <div className={styles.stack}>
      <form ref={formRef} className={styles.form} noValidate onSubmit={submit}>
        {failed ? (
          <div ref={errorRef} tabIndex={-1} className={styles.fullRow}>
            <ErrorState
              title={SETTINGS_COPY.failedTitle}
              description={SETTINGS_COPY.failedBody}
              headingLevel={4}
              announce
            />
          </div>
        ) : null}
        <TextField
          name="name"
          label={SETTINGS_COPY.name}
          defaultValue={SETTINGS_COPY.initialName}
          autoComplete="off"
          required
          error={errors.name}
        />
        <TextField
          name="email"
          type="email"
          label={SETTINGS_COPY.email}
          defaultValue={SETTINGS_COPY.initialEmail}
          autoComplete="off"
          required
          error={errors.email}
        />
        <Select
          name="timeZone"
          label={SETTINGS_COPY.timeZone}
          options={EXAMPLE_TIME_ZONES}
          defaultValue={EXAMPLE_TIME_ZONES[0].value}
        />
        <RadioGroup
          legend={SETTINGS_COPY.digest}
          name="digest"
          options={EXAMPLE_DIGEST_OPTIONS}
          defaultValue="weekly"
        />
        <div className={styles.fullRow}>
          <Switch name="mentions" label={SETTINGS_COPY.mentions} defaultChecked />
        </div>
        <div className={`${styles.actions} ${styles.fullRow}`}>
          <Button type="submit" variant="solid" loading={saving}>
            {failed ? SETTINGS_COPY.retry : SETTINGS_COPY.save}
          </Button>
          <Switch
            label={SETTINGS_COPY.fail}
            checked={failNext}
            onChange={(event) => setFailNext(event.target.checked)}
          />
        </div>
      </form>
      <ToastRegion
        toasts={toasts}
        onDismiss={dismiss}
        placement="inline"
        label={SETTINGS_COPY.regionLabel}
      />
    </div>
  );
};

const OWNER_OPTIONS = [...new Set(EXAMPLE_SERVICES.map((service) => service.owner))].map(
  (owner) => ({ value: owner, label: owner })
);

export const SearchComposition = () => {
  const [query, setQuery] = useState("");
  const [owner, setOwner] = useState("");
  const [message, announce] = useAnnouncer();
  const searchRef = useRef<HTMLInputElement>(null);
  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return EXAMPLE_SERVICES.filter(
      (service) => (!owner || service.owner === owner) && (!needle || service.name.includes(needle))
    );
  }, [query, owner]);
  const count = SEARCH_COPY.count(results.length, EXAMPLE_SERVICES.length);

  useEffect(() => {
    const timeout = window.setTimeout(() => announce(count), COUNT_DELAY_MS);
    return () => window.clearTimeout(timeout);
  }, [count, announce]);

  const clear = () => {
    setQuery("");
    setOwner("");
    searchRef.current?.focus();
  };

  return (
    <div className={styles.stack}>
      <div className={styles.controls} role="search">
        <TextField
          ref={searchRef}
          type="search"
          label={SEARCH_COPY.search}
          size="sm"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <Select
          label={SEARCH_COPY.owner}
          size="sm"
          emptyOption={SEARCH_COPY.allOwners}
          options={OWNER_OPTIONS}
          value={owner}
          onChange={(event) => setOwner(event.target.value)}
        />
      </div>
      <p className={styles.mute} aria-hidden="true">
        {count}
      </p>
      <LiveRegion visuallyHidden>{message}</LiveRegion>
      {results.length === 0 ? (
        <EmptyState
          title={SEARCH_COPY.emptyTitle}
          description={SEARCH_COPY.emptyBody(query.trim())}
          headingLevel={4}
          action={
            <Button size="sm" onClick={clear}>
              {SEARCH_COPY.clear}
            </Button>
          }
        />
      ) : (
        <DataTable
          caption={SEARCH_COPY.resultsLabel}
          columns={EXAMPLE_SERVICE_COLUMNS}
          rows={results}
          rowKey="name"
          size="sm"
        />
      )}
    </div>
  );
};

const DEPLOY_COLUMNS: readonly DataTableColumn<ExampleDeploy>[] = [
  { key: "service", header: TABLE_COPY.columns.service, sortable: true },
  { key: "environment", header: TABLE_COPY.columns.environment, sortable: true },
  { key: "duration", header: TABLE_COPY.columns.duration, align: "end", sortable: true },
  { key: "status", header: TABLE_COPY.columns.status, sortable: true },
];

export const TableComposition = () => {
  const [sort, setSort] = useState<SortState<keyof ExampleDeploy & string> | null>(null);
  const [page, setPage] = useState(1);
  const pageCount = Math.ceil(EXAMPLE_DEPLOYS.length / TABLE_COPY.pageSize);
  const rows = useMemo(() => {
    const sorted = sort ? sortRows(EXAMPLE_DEPLOYS, sort) : EXAMPLE_DEPLOYS;
    const start = (page - 1) * TABLE_COPY.pageSize;
    return sorted.slice(start, start + TABLE_COPY.pageSize);
  }, [sort, page]);
  return (
    <div className={styles.stack}>
      <DataTable
        caption={TABLE_COPY.caption}
        columns={DEPLOY_COLUMNS}
        rows={rows}
        rowKey="id"
        sort={sort}
        onSortChange={(next) => {
          setSort(next);
          setPage(1);
        }}
        size="sm"
      />
      <Pagination
        page={page}
        pageCount={pageCount}
        onPageChange={setPage}
        label={TABLE_COPY.paginationLabel}
      />
    </div>
  );
};

export const ConfirmComposition = () => {
  const [projects, setProjects] = useState<readonly string[]>(CONFIRM_COPY.projects);
  const [pending, setPending] = useState<string | null>(null);
  const { toasts, push, dismiss } = useToasts();
  const headingRef = useRef<HTMLHeadingElement>(null);
  // Points at the heading only after a delete, when the button that opened the dialog is gone;
  // otherwise the dialog returns focus to that button.
  const returnRef = useRef<HTMLElement | null>(null);
  const actionsRef = useRef<HTMLDivElement>(null);

  // Cancel is the safe default. It is focused after the Dialog's effect opens it, because React's
  // autoFocus runs at mount, while the dialog is closed.
  useEffect(() => {
    if (pending) actionsRef.current?.querySelector("button")?.focus();
  }, [pending]);

  const restore = (name: string) => {
    setProjects((current) =>
      CONFIRM_COPY.projects.filter((project) => project === name || current.includes(project))
    );
    push({ message: CONFIRM_COPY.restored(name), tone: "info" });
  };

  const confirm = () => {
    if (!pending) return;
    const name = pending;
    returnRef.current = headingRef.current;
    setProjects((current) => current.filter((project) => project !== name));
    setPending(null);
    push({
      message: CONFIRM_COPY.deleted(name),
      tone: "success",
      action: { label: CONFIRM_COPY.undo, onAction: () => restore(name) },
    });
  };

  return (
    <div className={styles.stack}>
      <h4 ref={headingRef} tabIndex={-1} className={styles.logTitle}>
        {CONFIRM_COPY.heading}
      </h4>
      {projects.length === 0 ? <p className={styles.mute}>{CONFIRM_COPY.empty}</p> : null}
      <ul className={styles.rows}>
        {projects.map((project) => (
          <li key={project}>
            <span>{project}</span>
            <Button
              size="sm"
              onClick={() => {
                returnRef.current = null;
                setPending(project);
              }}
            >
              {CONFIRM_COPY.delete(project)}
            </Button>
          </li>
        ))}
      </ul>
      <div>
        <Button size="sm" variant="quiet" onClick={() => setProjects(CONFIRM_COPY.projects)}>
          {CONFIRM_COPY.reset}
        </Button>
      </div>
      <Dialog
        open={pending !== null}
        onClose={() => setPending(null)}
        title={CONFIRM_COPY.title}
        returnFocusRef={returnRef}
      >
        <div className={styles.stack}>
          <p>{pending ? CONFIRM_COPY.body(pending) : ""}</p>
          <div ref={actionsRef} className={styles.actions}>
            <Button onClick={() => setPending(null)}>{CONFIRM_COPY.cancel}</Button>
            <Button variant="solid" onClick={confirm}>
              {CONFIRM_COPY.confirm}
            </Button>
          </div>
        </div>
      </Dialog>
      <ToastRegion
        toasts={toasts}
        onDismiss={dismiss}
        placement="inline"
        label={CONFIRM_COPY.regionLabel}
      />
    </div>
  );
};

const TONES: readonly ToastTone[] = ["info", "success", "error"];

export const NotificationsComposition = () => {
  const { toasts, push, dismiss, clear } = useToasts();
  const [withAction, setWithAction] = useState(false);
  return (
    <div className={styles.stack}>
      <div className={styles.controls}>
        {TONES.map((tone) => (
          <Button
            key={tone}
            size="sm"
            onClick={() =>
              push({
                message: NOTIFICATION_COPY.messages[tone],
                tone,
                ...(withAction
                  ? { action: { label: NOTIFICATION_COPY.action, onAction: () => {} } }
                  : {}),
              })
            }
          >
            {NOTIFICATION_COPY.send[tone]}
          </Button>
        ))}
        <Switch
          label={NOTIFICATION_COPY.withAction}
          checked={withAction}
          onChange={(event) => setWithAction(event.target.checked)}
        />
        <Button size="sm" variant="quiet" onClick={clear} disabled={toasts.length === 0}>
          {NOTIFICATION_COPY.clear}
        </Button>
      </div>
      <ToastRegion
        toasts={toasts}
        onDismiss={dismiss}
        placement="inline"
        label={NOTIFICATION_COPY.regionLabel}
      />
    </div>
  );
};

const RECENT_COLUMNS: readonly DataTableColumn<ExampleDeploy>[] = DEPLOY_COLUMNS.map((column) => ({
  ...column,
  sortable: false,
}));

export const DashboardComposition = () => {
  const [loading, setLoading] = useState(false);
  return (
    <div className={styles.stack}>
      <div className={styles.controls}>
        <Switch
          label={DASHBOARD_COPY.loading}
          checked={loading}
          onChange={(event) => setLoading(event.target.checked)}
        />
      </div>
      <div className={styles.dashboard} aria-busy={loading || undefined}>
        {loading ? (
          <Skeleton shape="block" lines={4} label={DASHBOARD_COPY.loadingLabel} />
        ) : (
          <>
            <ul className={styles.tiles}>
              {DASHBOARD_COPY.tiles.map((tile) => (
                <li key={tile.label}>
                  <span className={styles.tileLabel}>{tile.label}</span>
                  <span className={styles.tileValue}>{tile.value}</span>
                </li>
              ))}
            </ul>
            <div className={styles.panels}>
              <section className={styles.panel} aria-labelledby="dashboard-progress-title">
                <h4 id="dashboard-progress-title" className={styles.logTitle}>
                  {DASHBOARD_COPY.progressHeading}
                </h4>
                {DASHBOARD_COPY.progress.map((item) => (
                  <Progress
                    key={item.label}
                    label={item.label}
                    value={item.value}
                    max={item.max}
                    showValue
                  />
                ))}
              </section>
              <div className={styles.panel}>
                <DataTable
                  caption={DASHBOARD_COPY.tableCaption}
                  columns={RECENT_COLUMNS}
                  rows={EXAMPLE_DEPLOYS.slice(0, 4)}
                  rowKey="id"
                  size="sm"
                />
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
