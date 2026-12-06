import { type ReactNode, useId, useState } from "react";

import { ACCORDION_ITEMS } from "data/architectureLab/components";
import styles from "features/playground/architecture/components/patterns/Accordion.module.css";

interface AccordionItemProps {
  title: string;
  defaultOpen?: boolean;
  children: ReactNode;
}

export const AccordionItem = ({ title, defaultOpen = false, children }: AccordionItemProps) => {
  const id = useId();
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={styles.item}>
      <h4 className={styles.heading}>
        <button
          type="button"
          id={id}
          className={styles.trigger}
          aria-expanded={open}
          aria-controls={`${id}-panel`}
          onClick={() => setOpen(!open)}
        >
          {title}
        </button>
      </h4>
      <div
        id={`${id}-panel`}
        role="region"
        aria-labelledby={id}
        className={styles.panel}
        hidden={!open}
      >
        {children}
      </div>
    </div>
  );
};

export const Accordion = ({ children }: { children: ReactNode }) => (
  <div className={styles.accordion}>{children}</div>
);

export const CompositionDemo = () => (
  <Accordion>
    {ACCORDION_ITEMS.map((item) => (
      <AccordionItem key={item.id} title={item.title} defaultOpen={item.id === "billing"}>
        <p className={styles.body}>{item.body}</p>
      </AccordionItem>
    ))}
  </Accordion>
);
