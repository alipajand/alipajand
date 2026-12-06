import { useId, useState } from "react";

import { Button } from "components/hairline/Button/Button";
import {
  ACCORDION_ITEMS,
  type AccordionItemData,
  PATTERN_COPY,
} from "data/architectureLab/components";
import styles from "features/playground/architecture/components/patterns/Accordion.module.css";

interface UncontrolledAccordionProps {
  items: readonly AccordionItemData[];
  defaultOpen?: readonly string[];
  onOpenChange?: (open: readonly string[]) => void;
}

export const UncontrolledAccordion = ({
  items,
  defaultOpen = [],
  onOpenChange,
}: UncontrolledAccordionProps) => {
  const baseId = useId();
  const [open, setOpen] = useState(defaultOpen);
  const toggle = (id: string) => {
    const next = open.includes(id) ? open.filter((item) => item !== id) : [...open, id];
    setOpen(next);
    onOpenChange?.(next);
  };
  return (
    <div className={styles.accordion}>
      {items.map((item) => (
        <div key={item.id} className={styles.item}>
          <h4 className={styles.heading}>
            <button
              type="button"
              id={`${baseId}-${item.id}`}
              className={styles.trigger}
              aria-expanded={open.includes(item.id)}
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
            hidden={!open.includes(item.id)}
          >
            {item.body}
          </div>
        </div>
      ))}
    </div>
  );
};

export const UncontrolledDemo = () => {
  const [generation, setGeneration] = useState(0);
  return (
    <div className={styles.demo}>
      <div className={styles.toolbar}>
        <Button size="sm" variant="outline" onClick={() => setGeneration(generation + 1)}>
          {PATTERN_COPY.reset}
        </Button>
        <output className={styles.state}>{PATTERN_COPY.remounts(generation)}</output>
      </div>
      <UncontrolledAccordion key={generation} items={ACCORDION_ITEMS} defaultOpen={["billing"]} />
    </div>
  );
};
