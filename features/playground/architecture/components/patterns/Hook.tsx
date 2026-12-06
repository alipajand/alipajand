import { useId, useState } from "react";

import { ACCORDION_ITEMS, PATTERN_COPY } from "data/architectureLab/components";
import styles from "features/playground/architecture/components/patterns/Accordion.module.css";

interface AccordionOptions {
  multiple?: boolean;
  defaultOpen?: readonly string[];
}

export const useAccordion = ({ multiple = false, defaultOpen = [] }: AccordionOptions = {}) => {
  const baseId = useId();
  const [open, setOpen] = useState(defaultOpen);
  const isOpen = (id: string) => open.includes(id);
  const toggle = (id: string) =>
    setOpen((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : multiple
          ? [...current, id]
          : [id]
    );
  return {
    open,
    isOpen,
    toggle,
    getTriggerProps: (id: string) => ({
      type: "button" as const,
      id: `${baseId}-${id}`,
      "aria-expanded": isOpen(id),
      "aria-controls": `${baseId}-${id}-panel`,
      onClick: () => toggle(id),
    }),
    getPanelProps: (id: string) => ({
      id: `${baseId}-${id}-panel`,
      role: "region" as const,
      "aria-labelledby": `${baseId}-${id}`,
      hidden: !isOpen(id),
    }),
  };
};

export const HookDemo = () => {
  const accordion = useAccordion({ multiple: true });
  return (
    <ul className={styles.rows}>
      {ACCORDION_ITEMS.map((item) => (
        <li key={item.id} className={styles.row}>
          <h4 className={styles.rowTitle}>{item.title}</h4>
          <button {...accordion.getTriggerProps(item.id)} className={styles.link}>
            {accordion.isOpen(item.id) ? PATTERN_COPY.hideDetails : PATTERN_COPY.showDetails}
          </button>
          <p {...accordion.getPanelProps(item.id)} className={styles.rowBody}>
            {item.body}
          </p>
        </li>
      ))}
    </ul>
  );
};
