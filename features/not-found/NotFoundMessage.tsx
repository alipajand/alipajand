import styles from "features/not-found/NotFoundMessage.module.css";
import { NOT_FOUND_STATUS_LABEL } from "data/notFound";

interface NotFoundMessageProps {
  code: string;
  title: string;
  titleId: string;
  description: string;
  tip: string;
}

export const NotFoundMessage = ({
  code,
  title,
  titleId,
  description,
  tip,
}: NotFoundMessageProps) => (
  <section className={styles.message} aria-labelledby={titleId}>
    <p className={styles.status}>
      {NOT_FOUND_STATUS_LABEL} · {code}
    </p>
    <h1 id={titleId} className={styles.title}>
      {title}
    </h1>
    <p className={styles.description}>{description}</p>
    <p className={styles.tip}>{tip}</p>
  </section>
);
