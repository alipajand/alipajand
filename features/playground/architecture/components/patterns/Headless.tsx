import type { ReactNode } from "react";

import { ACCORDION_ITEMS, PATTERN_COPY } from "data/architectureLab/components";
import styles from "features/playground/architecture/components/patterns/Accordion.module.css";
import { useAccordion } from "features/playground/architecture/components/patterns/Hook";

type AccordionApi = ReturnType<typeof useAccordion>;

interface AccordionStateProps {
  multiple?: boolean;
  defaultOpen?: readonly string[];
  children: (accordion: AccordionApi) => ReactNode;
}

export const AccordionState = ({ children, ...options }: AccordionStateProps) =>
  children(useAccordion(options));

export const HeadlessDemo = () => (
  <AccordionState multiple defaultOpen={["billing"]}>
    {(accordion) => (
      <div className={styles.cards}>
        <p className={styles.state}>
          {PATTERN_COPY.opened(accordion.open.length, ACCORDION_ITEMS.length)}
        </p>
        {ACCORDION_ITEMS.map((item) => (
          <section
            key={item.id}
            className={styles.card}
            data-open={accordion.isOpen(item.id) ? "" : undefined}
          >
            <h4 className={styles.heading}>
              <button {...accordion.getTriggerProps(item.id)} className={styles.trigger}>
                {item.title}
              </button>
            </h4>
            <div {...accordion.getPanelProps(item.id)} className={styles.panel}>
              {item.body}
            </div>
          </section>
        ))}
      </div>
    )}
  </AccordionState>
);
