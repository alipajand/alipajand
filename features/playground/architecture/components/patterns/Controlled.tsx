import { useId, useState } from "react";

import { Button } from "components/hairline/Button/Button";
import {
  ACCORDION_ITEMS,
  type AccordionItemData,
  PATTERN_COPY,
} from "data/architectureLab/components";
import styles from "features/playground/architecture/components/patterns/Accordion.module.css";

interface ControlledAccordionProps {
  items: readonly AccordionItemData[];
  open: readonly string[];
  onOpenChange: (open: readonly string[]) => void;
}

export const ControlledAccordion = ({ items, open, onOpenChange }: ControlledAccordionProps) => {
  const baseId = useId();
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
                aria-expanded={expanded}
                aria-controls={`${baseId}-${item.id}-panel`}
                onClick={() =>
                  onOpenChange(expanded ? open.filter((id) => id !== item.id) : [...open, item.id])
                }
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

export const ControlledDemo = () => {
  const [open, setOpen] = useState<readonly string[]>(["billing"]);
  return (
    <div className={styles.demo}>
      <div className={styles.toolbar}>
        <Button
          size="sm"
          variant="outline"
          onClick={() => setOpen(ACCORDION_ITEMS.map((item) => item.id))}
        >
          {PATTERN_COPY.openAll}
        </Button>
        <Button size="sm" variant="outline" onClick={() => setOpen([])}>
          {PATTERN_COPY.closeAll}
        </Button>
        <output className={styles.state}>
          {PATTERN_COPY.parentState} {JSON.stringify(open)}
        </output>
      </div>
      <ControlledAccordion items={ACCORDION_ITEMS} open={open} onOpenChange={setOpen} />
    </div>
  );
};
