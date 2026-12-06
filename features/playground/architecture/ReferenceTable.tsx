import styles from "features/playground/architecture/Architecture.module.css";

interface ReferenceTableProps<K extends string> {
  id: string;
  title: string;
  caption: string;
  headers: Readonly<Record<K, string>>;
  rows: readonly Readonly<Record<K, string>>[];
  /** The column that names each row. */
  rowHeader: K;
  sources?: readonly { label: string; href: string }[];
  sourcesLabel?: string;
}

/** A server-rendered reference table that scrolls inside its own region on narrow screens. */
export const ReferenceTable = <K extends string>({
  id,
  title,
  caption,
  headers,
  rows,
  rowHeader,
  sources,
  sourcesLabel,
}: ReferenceTableProps<K>) => {
  const columns = Object.keys(headers) as K[];
  return (
    <section id={id} className={styles.reference} aria-labelledby={`${id}-title`}>
      <h3 id={`${id}-title`} className={styles.referenceTitle}>
        {title}
      </h3>
      <div
        className={styles.tableScroll}
        role="region"
        aria-labelledby={`${id}-title`}
        tabIndex={0}
      >
        <table className={styles.table}>
          <caption className={styles.tableCaption}>{caption}</caption>
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column} scope="col">
                  {headers[column]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={index}>
                {columns.map((column) =>
                  column === rowHeader ? (
                    <th key={column} scope="row">
                      {row[column]}
                    </th>
                  ) : (
                    <td key={column}>{row[column]}</td>
                  )
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {sources?.length ? (
        <p className={styles.sources}>
          {sourcesLabel}{" "}
          {sources.map((source, index) => (
            <span key={source.href}>
              {index > 0 ? ", " : null}
              <a href={source.href}>{source.label}</a>
            </span>
          ))}
        </p>
      ) : null}
    </section>
  );
};
