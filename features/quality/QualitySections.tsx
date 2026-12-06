import type { ReactNode } from "react";

import { EvidenceBadge } from "components/hairline/Badge/Badge";
import { Disclosure } from "components/hairline/Disclosure/Disclosure";
import styles from "features/quality/Quality.module.css";
import { QualityTable } from "features/quality/QualityTable";
import {
  QUALITY_ACCESSIBILITY,
  QUALITY_ARCHITECTURE,
  QUALITY_CI_STATES,
  QUALITY_GLANCE_LABELS,
  QUALITY_HISTORY,
  QUALITY_METHOD,
  QUALITY_PERFORMANCE,
  QUALITY_RELEASE,
  QUALITY_RELIABILITY,
  QUALITY_SECTIONS,
  QUALITY_SOURCES,
  qualityOfBudget,
  qualityPassing,
  qualitySpecCount,
} from "data/quality";
import { formatShortDate } from "utils/date";
import {
  advisorySummary,
  advisoryTotal,
  browserCounts,
  ciState,
  type CiState,
  commitUrl,
  formatCount,
  formatKilobytes,
  formatMilliseconds,
  formatShare,
  latestRuns,
  renderingLabel,
  routeClassSummaries,
  runMinutes,
  shortSha,
  specArea,
  specsByArea,
  type BudgetStatus,
} from "utils/quality";
import type { QualitySnapshot } from "utils/qualitySnapshot";

type Section = (typeof QUALITY_SECTIONS)[keyof typeof QUALITY_SECTIONS];

const QualitySection = ({ section, children }: { section: Section; children: ReactNode }) => (
  <section id={section.id} className={styles.section} aria-labelledby={`${section.id}-title`}>
    <h2 id={`${section.id}-title`} className={styles.heading}>
      {section.title}
    </h2>
    <div className={styles.body}>{children}</div>
  </section>
);

const ciLabel = (state: CiState): string => {
  switch (state.kind) {
    case "unavailable":
      return QUALITY_CI_STATES.unavailable;
    case "none":
      return QUALITY_CI_STATES.none;
    case "passed":
      return QUALITY_CI_STATES.passed(state.total);
    case "failed":
      return QUALITY_CI_STATES.failed(state.failed, state.total);
  }
};

const STATUS_LABELS: Record<BudgetStatus, string> = {
  within: QUALITY_PERFORMANCE.withinBudget,
  over: QUALITY_PERFORMANCE.overBudget,
  reported: QUALITY_PERFORMANCE.reportedOnly,
  none: QUALITY_PERFORMANCE.notBudgeted,
};

export const QualityGlance = ({ snapshot }: { snapshot: QualitySnapshot }) => {
  const home = snapshot.routes.find((route) => route.path === "/");
  const homeBudget = snapshot.budgets.classes.find((entry) => entry.id === home?.budgetId);
  const production = snapshot.dependencies.audit?.production;
  const items: { label: string; value: string; kind: "measured" | "reported"; source: string }[] = [
    {
      label: QUALITY_GLANCE_LABELS.unit,
      value: qualityPassing(snapshot.unit.passed, snapshot.unit.tests),
      kind: "measured",
      source: QUALITY_SOURCES.jest,
    },
    {
      label: QUALITY_GLANCE_LABELS.coverage,
      value: formatShare(snapshot.unit.coverage.lines),
      kind: "measured",
      source: QUALITY_SOURCES.jest,
    },
    {
      label: QUALITY_GLANCE_LABELS.browser,
      value: qualitySpecCount(snapshot.e2e.tests, snapshot.e2e.specs.length),
      kind: "measured",
      source: QUALITY_SOURCES.playwright,
    },
    {
      label: QUALITY_GLANCE_LABELS.ci,
      value: ciLabel(ciState(snapshot.verification.runs)),
      kind: "reported",
      source: QUALITY_SOURCES.github,
    },
    ...(home
      ? [
          {
            label: QUALITY_GLANCE_LABELS.homeJs,
            value:
              homeBudget?.jsGzipBytes != null
                ? qualityOfBudget(
                    formatKilobytes(home.js.gzipBytes),
                    formatKilobytes(homeBudget.jsGzipBytes)
                  )
                : formatKilobytes(home.js.gzipBytes),
            kind: "measured" as const,
            source: QUALITY_SOURCES.build,
          },
        ]
      : []),
    ...(production
      ? [
          {
            label: QUALITY_GLANCE_LABELS.advisories,
            value: String(advisoryTotal(production)),
            kind: "measured" as const,
            source: QUALITY_SOURCES.audit,
          },
        ]
      : []),
  ];

  return (
    <QualitySection section={QUALITY_SECTIONS.glance}>
      <dl className={styles.glance}>
        {items.map((item) => (
          <div key={item.label}>
            <dt>{item.label}</dt>
            <dd>
              <span>{item.value}</span>
              <EvidenceBadge kind={item.kind} source={item.source} />
            </dd>
          </div>
        ))}
      </dl>
    </QualitySection>
  );
};

export const QualityReliability = ({ snapshot }: { snapshot: QualitySnapshot }) => {
  const { unit, e2e, verification } = snapshot;
  const copy = QUALITY_RELIABILITY;
  const browsers = browserCounts(e2e);
  const runs = verification.runs === null ? null : latestRuns(verification.runs);

  return (
    <QualitySection section={QUALITY_SECTIONS.reliability}>
      <p className={styles.sectionLede}>{copy.lede}</p>
      <QualityTable
        id="quality-unit"
        caption={copy.unitCaption}
        evidence="measured"
        source={QUALITY_SOURCES.jest}
        columns={[
          { header: copy.unitHeaders.suites, align: "end" },
          { header: copy.unitHeaders.tests, align: "end" },
          { header: copy.unitHeaders.passed, align: "end" },
          { header: copy.unitHeaders.failed, align: "end" },
          { header: copy.unitHeaders.skipped, align: "end" },
        ]}
        rows={[
          {
            key: "jest",
            cells: [unit.suites, unit.tests, unit.passed, unit.failed, unit.skipped].map(
              formatCount
            ),
          },
        ]}
      />
      <QualityTable
        id="quality-coverage"
        caption={copy.coverageCaption(unit.coverage.files)}
        evidence="measured"
        source={QUALITY_SOURCES.jest}
        columns={[
          { header: copy.coverageHeaders.measure },
          { header: copy.coverageHeaders.covered, align: "end" },
          { header: copy.coverageHeaders.total, align: "end" },
          { header: copy.coverageHeaders.share, align: "end" },
        ]}
        rows={(["lines", "statements", "functions", "branches"] as const).map((key) => ({
          key,
          cells: [
            copy.coverageLabels[key],
            formatCount(unit.coverage[key].covered),
            formatCount(unit.coverage[key].total),
            formatShare(unit.coverage[key]),
          ],
        }))}
        note={copy.coverageNote}
      />
      {runs === null || runs.length === 0 ? (
        <p className={styles.figureNote}>{runs === null ? copy.runsUnavailable : copy.runsNone}</p>
      ) : (
        <QualityTable
          id="quality-runs"
          caption={copy.runsCaption}
          evidence="reported"
          source={QUALITY_SOURCES.github}
          columns={[
            { header: copy.runsHeaders.workflow },
            { header: copy.runsHeaders.event },
            { header: copy.runsHeaders.result },
            { header: copy.runsHeaders.jobs, align: "end" },
            { header: copy.runsHeaders.duration, align: "end" },
          ]}
          rows={runs.map((run) => ({
            key: run.url,
            cells: [
              <a key="link" href={run.url} aria-label={copy.runLink(run.workflow)}>
                {run.workflow}
              </a>,
              run.event.replaceAll("_", " "),
              run.conclusion.replaceAll("_", " "),
              `${run.jobs.filter((job) => job.conclusion === "success").length} of ${run.jobs.length}`,
              `${runMinutes(run)} min`,
            ],
          }))}
        />
      )}
      <QualityTable
        id="quality-browsers"
        caption={copy.browsersCaption}
        evidence="measured"
        source={QUALITY_SOURCES.playwright}
        columns={[
          { header: copy.browsersHeaders.browser },
          { header: copy.browsersHeaders.tests, align: "end" },
        ]}
        rows={(["chromium", "webkit", "firefox"] as const).map((browser) => ({
          key: browser,
          cells: [copy.browserNames[browser], formatCount(browsers[browser])],
        }))}
        note={copy.browsersNote}
      />
      <Disclosure summary={copy.inventorySummary}>
        <QualityTable
          id="quality-specs"
          caption={copy.inventoryCaption}
          evidence="measured"
          source={QUALITY_SOURCES.playwright}
          columns={[
            { header: copy.inventoryHeaders.spec },
            { header: copy.inventoryHeaders.area },
            { header: copy.inventoryHeaders.tests, align: "end" },
            { header: copy.inventoryHeaders.webkit, align: "end" },
            { header: copy.inventoryHeaders.firefox, align: "end" },
            { header: copy.inventoryHeaders.visual, align: "end" },
          ]}
          rows={specsByArea(e2e).flatMap((group) =>
            group.specs.map((spec) => ({
              key: spec.file,
              cells: [
                spec.file,
                group.label,
                formatCount(spec.tests),
                formatCount(spec.webkit),
                formatCount(spec.firefox),
                formatCount(spec.visual),
              ],
            }))
          )}
        />
      </Disclosure>
    </QualitySection>
  );
};

export const QualityPerformance = ({ snapshot }: { snapshot: QualitySnapshot }) => {
  const copy = QUALITY_PERFORMANCE;
  const { vitals, machine, lazyChunks, budgets } = snapshot;
  const classes = routeClassSummaries(snapshot);
  const budgetCell = (bytes: number | null) => (bytes === null ? "—" : formatKilobytes(bytes));

  return (
    <QualitySection section={QUALITY_SECTIONS.performance}>
      <p className={styles.sectionLede}>{copy.lede}</p>
      <QualityTable
        id="quality-budgets"
        caption={copy.classesCaption}
        evidence="measured"
        source={QUALITY_SOURCES.build}
        columns={[
          { header: copy.classesHeaders.pages },
          { header: copy.classesHeaders.count, align: "end" },
          { header: copy.classesHeaders.rendering },
          { header: copy.classesHeaders.js, align: "end" },
          { header: copy.classesHeaders.jsBudget, align: "end" },
          { header: copy.classesHeaders.css, align: "end" },
          { header: copy.classesHeaders.status },
        ]}
        rows={classes.map((entry) => ({
          key: entry.id,
          cells: [
            entry.label,
            formatCount(entry.routes),
            entry.rendering,
            formatKilobytes(entry.largestJsBytes),
            budgetCell(entry.jsBudgetBytes),
            entry.cssBudgetBytes === null
              ? formatKilobytes(entry.largestCssBytes)
              : qualityOfBudget(
                  formatKilobytes(entry.largestCssBytes),
                  formatKilobytes(entry.cssBudgetBytes)
                ),
            <span key="status" className={styles.status} data-status={entry.status}>
              {STATUS_LABELS[entry.status]}
            </span>,
          ],
        }))}
        note={copy.lazy(
          lazyChunks.count,
          formatKilobytes(lazyChunks.largestGzipBytes),
          formatKilobytes(budgets.lazyChunkGzipBytes)
        )}
      />
      {vitals === null ? (
        <p className={styles.figureNote}>{copy.vitalsUnavailable}</p>
      ) : (
        <QualityTable
          id="quality-vitals"
          caption={copy.vitalsCaption}
          evidence="measured"
          source={QUALITY_SOURCES.vitals}
          columns={[
            { header: copy.vitalsHeaders.page },
            { header: copy.vitalsHeaders.viewport, align: "end" },
            { header: copy.vitalsHeaders.lcp, align: "end" },
            { header: copy.vitalsHeaders.cls, align: "end" },
            { header: copy.vitalsHeaders.longTask, align: "end" },
          ]}
          rows={vitals.results.map((result) => ({
            key: `${result.route}@${result.viewport}`,
            cells: [
              result.route,
              `${result.viewport} px`,
              formatMilliseconds(result.lcpMs),
              result.cls.toFixed(3),
              result.longestTaskMs === 0 ? "none" : formatMilliseconds(result.longestTaskMs),
            ],
          }))}
          note={copy.vitalsConditions(
            `${machine.platform} ${machine.arch} (${machine.cpus} cores)`,
            formatMilliseconds(vitals.limits.lcpMs),
            String(vitals.limits.cls),
            formatMilliseconds(vitals.limits.longTaskMs)
          )}
        />
      )}
      <p className={styles.figureNote}>{copy.fieldNote}</p>
      <Disclosure summary={copy.routesSummary}>
        <QualityTable
          id="quality-routes"
          caption={copy.routesCaption}
          evidence="measured"
          source={QUALITY_SOURCES.build}
          columns={[
            { header: copy.routesHeaders.page },
            { header: copy.routesHeaders.rendering },
            { header: copy.routesHeaders.js, align: "end" },
            { header: copy.routesHeaders.css, align: "end" },
            { header: copy.routesHeaders.html, align: "end" },
          ]}
          rows={snapshot.routes.map((route) => ({
            key: route.path,
            cells: [
              route.path,
              renderingLabel([route]),
              formatKilobytes(route.js.gzipBytes),
              formatKilobytes(route.css.gzipBytes),
              formatKilobytes(route.htmlBytes),
            ],
          }))}
          note={copy.htmlNote}
        />
      </Disclosure>
    </QualitySection>
  );
};

export const QualityAccessibility = ({ snapshot }: { snapshot: QualitySnapshot }) => {
  const copy = QUALITY_ACCESSIBILITY;
  const { axe } = snapshot.e2e;
  const specs = snapshot.e2e.specs.filter((spec) => specArea(spec.file) === "accessibility");

  return (
    <QualitySection section={QUALITY_SECTIONS.accessibility}>
      <p className={styles.sectionLede}>{copy.lede}</p>
      <div className={styles.figure}>
        <div className={styles.figureHead}>
          <h3 className={styles.caption}>{copy.rulesCaption}</h3>
          <EvidenceBadge kind="reported" source={QUALITY_SOURCES.gates} />
        </div>
        <dl className={styles.pairs}>
          <div>
            <dt>{copy.rulesLabels.tags}</dt>
            <dd>{axe.tags.join(", ")}</dd>
          </div>
          <div>
            <dt>{copy.rulesLabels.disabled}</dt>
            <dd>{axe.disabledRules}</dd>
          </div>
          <div>
            <dt>{copy.rulesLabels.known}</dt>
            <dd>{axe.knownFindings}</dd>
          </div>
        </dl>
      </div>
      <QualityTable
        id="quality-accessibility"
        caption={copy.areaCaption}
        evidence="measured"
        source={QUALITY_SOURCES.playwright}
        columns={[
          { header: QUALITY_RELIABILITY.inventoryHeaders.spec },
          { header: QUALITY_RELIABILITY.inventoryHeaders.tests, align: "end" },
          { header: QUALITY_RELIABILITY.inventoryHeaders.webkit, align: "end" },
        ]}
        rows={specs.map((spec) => ({
          key: spec.file,
          cells: [spec.file, formatCount(spec.tests), formatCount(spec.webkit)],
        }))}
        note={copy.areaNote}
      />
    </QualitySection>
  );
};

export const QualityArchitecture = ({ snapshot }: { snapshot: QualitySnapshot }) => {
  const copy = QUALITY_ARCHITECTURE;
  const { architecture, dependencies, toolchain } = snapshot;
  const audit = dependencies.audit;
  const rows: { label: string; value: string; kind: "measured" | "reported"; source: string }[] = [
    {
      label: copy.labels.pages,
      value: copy.pages(snapshot.routes.length, renderingLabel(snapshot.routes)),
      kind: "measured",
      source: QUALITY_SOURCES.build,
    },
    {
      label: copy.labels.handlers,
      value: copy.handlers(architecture.handlers),
      kind: "measured",
      source: QUALITY_SOURCES.source,
    },
    {
      label: copy.labels.modules,
      value: copy.modules(architecture.clientModules, architecture.modules),
      kind: "measured",
      source: QUALITY_SOURCES.source,
    },
    {
      label: copy.labels.components,
      value: copy.components(architecture.sharedComponents),
      kind: "measured",
      source: QUALITY_SOURCES.source,
    },
    {
      label: copy.labels.typescript,
      value: architecture.strictTypeScript ? copy.strict : copy.notStrict,
      kind: "reported",
      source: "tsconfig.json",
    },
    {
      label: copy.labels.dependencies,
      value: copy.dependencies(
        dependencies.runtime,
        dependencies.development,
        dependencies.installed
      ),
      kind: "measured",
      source: "package.json and pnpm-lock.yaml",
    },
    {
      label: copy.labels.advisories,
      value: audit
        ? copy.advisories(
            advisorySummary(audit.production, copy.noAdvisories),
            advisorySummary(audit.all, copy.noAdvisories)
          )
        : copy.auditUnavailable,
      kind: "measured",
      source: QUALITY_SOURCES.audit,
    },
    {
      label: copy.labels.toolchain,
      value: copy.toolchain(toolchain),
      kind: "reported",
      source: "installed package versions",
    },
  ];

  return (
    <QualitySection section={QUALITY_SECTIONS.architecture}>
      <p className={styles.sectionLede}>{copy.lede}</p>
      <dl className={styles.pairs}>
        {rows.map((row) => (
          <div key={row.label}>
            <dt>{row.label}</dt>
            <dd>
              {row.value} <EvidenceBadge kind={row.kind} source={row.source} />
            </dd>
          </div>
        ))}
      </dl>
    </QualitySection>
  );
};

export const QualityRelease = ({ snapshot }: { snapshot: QualitySnapshot }) => {
  const copy = QUALITY_RELEASE;
  const { hooks, workflows } = snapshot.verification;
  const hookLists = (
    [
      ["preCommit", hooks.preCommit],
      ["prePush", hooks.prePush],
    ] as const
  ).filter(([, commands]) => commands.length > 0);

  return (
    <QualitySection section={QUALITY_SECTIONS.release}>
      <div className={styles.figureHead}>
        <p className={styles.sectionLede}>{copy.lede}</p>
        <EvidenceBadge kind="reported" source={QUALITY_SOURCES.workflows} />
      </div>
      <ul className={styles.workflows}>
        {hookLists.map(([key, commands]) => (
          <li key={key} className={styles.workflow}>
            <h3 className={styles.workflowTitle}>{copy.hooks[key]}</h3>
            <ol className={styles.steps}>
              {commands.map((command, index) => (
                <li key={index}>
                  <code>{command}</code>
                </li>
              ))}
            </ol>
          </li>
        ))}
        {workflows.map((workflow) => (
          <li key={workflow.file} className={styles.workflow}>
            <h3 className={styles.workflowTitle}>{workflow.name}</h3>
            <p className={styles.meta}>
              {workflow.file} · {copy.triggers(workflow.triggers)}
            </p>
            {workflow.jobs.map((job) => (
              <div key={job.id} className={styles.figure}>
                <p className={styles.meta}>
                  {[
                    job.name,
                    job.manualOnly ? copy.manual : null,
                    job.parallel > 1 ? copy.parallel(job.parallel) : null,
                    job.timeoutMinutes === null ? null : copy.timeout(job.timeoutMinutes),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                <ol className={styles.steps}>
                  {job.steps.map((step, index) => (
                    <li key={index}>{step}</li>
                  ))}
                </ol>
              </div>
            ))}
          </li>
        ))}
      </ul>
      <p className={styles.figureNote}>{copy.branchNote}</p>
    </QualitySection>
  );
};

export const QualityHistory = ({ snapshot }: { snapshot: QualitySnapshot }) => {
  const copy = QUALITY_HISTORY;
  const { history } = snapshot;

  return (
    <QualitySection section={QUALITY_SECTIONS.history}>
      {history.length < 2 ? (
        <p className={styles.sectionLede}>{copy.single}</p>
      ) : (
        <QualityTable
          id="quality-history"
          caption={copy.caption}
          evidence="measured"
          source="earlier runs of pnpm data:quality"
          columns={[
            { header: copy.headers.collected },
            { header: copy.headers.commit },
            { header: copy.headers.unit, align: "end" },
            { header: copy.headers.browser, align: "end" },
            { header: copy.headers.coverage, align: "end" },
            { header: copy.headers.homeJs, align: "end" },
          ]}
          rows={[...history].reverse().map((entry) => ({
            key: entry.sha,
            cells: [
              <time key="date" dateTime={entry.collectedAt}>
                {formatShortDate(entry.collectedAt)}
              </time>,
              <a key="sha" href={commitUrl(entry.sha)}>
                <code>{shortSha(entry.sha)}</code>
              </a>,
              formatCount(entry.unitTests),
              formatCount(entry.e2eTests),
              formatShare(entry.lineCoverage),
              formatKilobytes(entry.homeJsGzipBytes),
            ],
          }))}
        />
      )}
    </QualitySection>
  );
};

export const QualityMethod = () => (
  <QualitySection section={QUALITY_SECTIONS.method}>
    <ul className={styles.list}>
      {QUALITY_METHOD.items.map((item, index) => (
        <li key={index}>{item}</li>
      ))}
    </ul>
    <div className={styles.figure}>
      <h3 id="quality-reproduce" className={styles.caption}>
        {QUALITY_METHOD.reproduceLabel}
      </h3>
      <pre className={styles.code} role="region" aria-labelledby="quality-reproduce" tabIndex={0}>
        <code>{QUALITY_METHOD.reproduceCommand}</code>
      </pre>
    </div>
    <div className={styles.figure}>
      <h3 className={styles.caption}>{QUALITY_METHOD.limitsLabel}</h3>
      <ul className={styles.list}>
        {QUALITY_METHOD.limits.map((item, index) => (
          <li key={index}>{item}</li>
        ))}
      </ul>
    </div>
  </QualitySection>
);
