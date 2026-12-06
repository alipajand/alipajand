"use client";

import { Button } from "components/hairline/Button/Button";
import { announce } from "components/lab/announcer";
import { formatMs } from "data/performanceLab/lab";
import { RESULTS_COPY } from "data/performanceLab/results";
import { describeEnvironment } from "features/playground/performance/measure/environment";
import { clearResults, useResults } from "features/playground/performance/measure/runs";
import { resultsToCsv, resultsToJson } from "features/playground/performance/model/results";
import styles from "features/playground/performance/Performance.module.css";
import { TableScroll } from "features/playground/performance/viz/Tables";

const download = (text: string, type: string, extension: string) => {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = RESULTS_COPY.fileName(extension);
  document.body.append(link);
  link.click();
  link.remove();
  // Revoking at once can cancel the download in some browsers.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const ResultsLab = () => {
  const results = useResults();
  const empty = results.length === 0;

  return (
    <div className={styles.stack}>
      <div className={styles.buttonRow}>
        <Button
          size="sm"
          disabled={empty}
          onClick={() =>
            download(resultsToJson(results, new Date().toISOString()), "application/json", "json")
          }
        >
          {RESULTS_COPY.downloadJson}
        </Button>
        <Button
          size="sm"
          disabled={empty}
          onClick={() => download(resultsToCsv(results), "text/csv", "csv")}
        >
          {RESULTS_COPY.downloadCsv}
        </Button>
        <Button
          size="sm"
          variant="quiet"
          disabled={empty}
          onClick={() => {
            clearResults();
            announce(RESULTS_COPY.cleared);
          }}
        >
          {RESULTS_COPY.clear}
        </Button>
      </div>
      {empty ? (
        <p className={styles.placeholder}>{RESULTS_COPY.empty}</p>
      ) : (
        <TableScroll
          caption={`${RESULTS_COPY.caption}: ${RESULTS_COPY.count(results.length)}`}
          captionId="session-results-caption"
        >
          <thead>
            <tr>
              <th scope="col">{RESULTS_COPY.headers.experiment}</th>
              <th scope="col">{RESULTS_COPY.headers.run}</th>
              <th scope="col">{RESULTS_COPY.headers.metric}</th>
              <th scope="col">{RESULTS_COPY.headers.count}</th>
              <th scope="col">{RESULTS_COPY.headers.median}</th>
              <th scope="col">{RESULTS_COPY.headers.p95}</th>
              <th scope="col">{RESULTS_COPY.headers.range}</th>
              <th scope="col">{RESULTS_COPY.headers.device}</th>
            </tr>
          </thead>
          <tbody>
            {results.map((result) => (
              <tr key={result.id}>
                <td>{result.experiment}</td>
                <th scope="row">
                  {result.label}
                  {result.note ? <span className={styles.rowNote}>{result.note}</span> : null}
                </th>
                <td>{result.metric}</td>
                <td className={styles.number}>{result.summary?.count ?? 0}</td>
                <td className={styles.number}>
                  {result.summary ? formatMs(result.summary.median) : "–"}
                </td>
                <td className={styles.number}>
                  {result.summary ? formatMs(result.summary.p95) : "–"}
                </td>
                <td className={styles.number}>
                  {result.summary
                    ? `${formatMs(result.summary.min)} to ${formatMs(result.summary.max)}`
                    : "–"}
                </td>
                <td>{describeEnvironment(result.environment)}</td>
              </tr>
            ))}
          </tbody>
        </TableScroll>
      )}
    </div>
  );
};

export default ResultsLab;
