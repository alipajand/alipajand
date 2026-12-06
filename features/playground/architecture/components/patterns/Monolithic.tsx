import { useId, useState } from "react";

import { ACCORDION_ITEMS, type AccordionItemData } from "data/architectureLab/components";
import styles from "features/playground/architecture/components/patterns/Accordion.module.css";

interface MonolithicAccordionProps {
  items: readonly AccordionItemData[];
  multiple?: boolean;
  defaultOpen?: readonly string[];
  iconPosition?: "start" | "end";
  onToggle?: (id: string, open: boolean) => void;
}

export const MonolithicAccordion = ({
  items,
  multiple = false,
  defaultOpen = [],
  iconPosition = "end",
  onToggle,
}: MonolithicAccordionProps) => {
  const baseId = useId();
  const [open, setOpen] = useState(defaultOpen);

  const toggle = (id: string) => {
    const isOpen = open.includes(id);
    setOpen(isOpen ? open.filter((item) => item !== id) : multiple ? [...open, id] : [id]);
    onToggle?.(id, !isOpen);
  };

  return (
    <div className={styles.accordion}>
      {items.map((item) => {
        const expanded = open.includes(item.id);
        return (
          <div key={item.id} className={styles.item}>
            <h4 className={styles.heading}>
              <button
                type="button"
                id={`${baseId}-${item.id}`}
                className={styles.trigger}
                data-icon={iconPosition}
                aria-expanded={expanded}
                aria-controls={`${baseId}-${item.id}-panel`}
                onClick={() => toggle(item.id)}
              >
                {item.title}
              </button>
            </h4>
            <div
              id={`${baseId}-${item.id}-panel`}
              role="region"
              aria-labelledby={`${baseId}-${item.id}`}
              className={styles.panel}
              hidden={!expanded}
            >
              {item.body}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export const MonolithicDemo = () => (
  <MonolithicAccordion items={ACCORDION_ITEMS} defaultOpen={["billing"]} iconPosition="start" />
);
