import { NotFoundMainFocus } from "components/NotFoundMainFocus/NotFoundMainFocus";
import { NotFoundMessage } from "features/not-found/NotFoundMessage";
import styles from "features/not-found/NotFoundPageContent.module.css";
import { NotFoundRoute } from "features/not-found/NotFoundRoute";
import { NotFoundWays } from "features/not-found/NotFoundWays";
import {
  NOT_FOUND_CODE,
  NOT_FOUND_DESCRIPTION,
  NOT_FOUND_KEYBOARD_TIP,
  NOT_FOUND_ROUTE_LABEL,
  NOT_FOUND_TITLE,
  NOT_FOUND_TITLE_ID,
} from "data/notFound";

export const NotFoundPageContent = () => (
  <>
    <NotFoundMainFocus />
    <NotFoundRoute code={NOT_FOUND_CODE} label={NOT_FOUND_ROUTE_LABEL} />
    <main
      id="main-content"
      tabIndex={-1}
      className={styles.main}
      aria-labelledby={NOT_FOUND_TITLE_ID}
    >
      <NotFoundMessage
        code={NOT_FOUND_CODE}
        title={NOT_FOUND_TITLE}
        titleId={NOT_FOUND_TITLE_ID}
        description={NOT_FOUND_DESCRIPTION}
        tip={NOT_FOUND_KEYBOARD_TIP}
      />
      <NotFoundWays />
    </main>
  </>
);
