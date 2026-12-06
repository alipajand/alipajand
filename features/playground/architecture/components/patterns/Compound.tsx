import {
  createContext,
  type KeyboardEvent,
  type ReactNode,
  use,
  useId,
  useRef,
  useState,
} from "react";

import { ACCORDION_ITEMS } from "data/architectureLab/components";
import styles from "features/playground/architecture/components/patterns/Accordion.module.css";

interface AccordionContextValue {
  baseId: string;
  isOpen: (value: string) => boolean;
  toggle: (value: string) => void;
}

const AccordionContext = createContext<AccordionContextValue | null>(null);
const ItemContext = createContext<string | null>(null);

const useAccordionParts = () => {
  const accordion = use(AccordionContext);
  const value = use(ItemContext);
  if (!accordion || value === null)
    throw new Error("Accordion parts must be inside Accordion.Item");
  const id = `${accordion.baseId}-${value}`;
  return { ...accordion, value, triggerId: id, panelId: `${id}-panel` };
};

interface RootProps {
  type?: "single" | "multiple";
  defaultValue?: readonly string[];
  children: ReactNode;
}

const Root = ({ type = "single", defaultValue = [], children }: RootProps) => {
  const baseId = useId();
  const root = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(defaultValue);
  const toggle = (value: string) =>
    setOpen((current) =>
      current.includes(value)
        ? current.filter((item) => item !== value)
        : type === "multiple"
          ? [...current, value]
          : [value]
    );

  const onKeyDown = (event: KeyboardEvent) => {
    const triggers = [
      ...(root.current?.querySelectorAll<HTMLButtonElement>("[data-trigger]") ?? []),
    ];
    const index = triggers.indexOf(event.target as HTMLButtonElement);
    if (index === -1) return;
    const next = {
      ArrowDown: (index + 1) % triggers.length,
      ArrowUp: (index - 1 + triggers.length) % triggers.length,
      Home: 0,
      End: triggers.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    triggers[next].focus();
  };

  return (
    <AccordionContext value={{ baseId, isOpen: (value) => open.includes(value), toggle }}>
      <div ref={root} className={styles.accordion} onKeyDown={onKeyDown}>
        {children}
      </div>
    </AccordionContext>
  );
};

const Item = ({ value, children }: { value: string; children: ReactNode }) => (
  <ItemContext value={value}>
    <div className={styles.item}>{children}</div>
  </ItemContext>
);

const Trigger = ({ children }: { children: ReactNode }) => {
  const { value, isOpen, toggle, triggerId, panelId } = useAccordionParts();
  return (
    <h4 className={styles.heading}>
      <button
        type="button"
        id={triggerId}
        data-trigger=""
        className={styles.trigger}
        aria-expanded={isOpen(value)}
        aria-controls={panelId}
        onClick={() => toggle(value)}
      >
        {children}
      </button>
    </h4>
  );
};

const Panel = ({ children }: { children: ReactNode }) => {
  const { value, isOpen, triggerId, panelId } = useAccordionParts();
  return (
    <div
      id={panelId}
      role="region"
      aria-labelledby={triggerId}
      className={styles.panel}
      hidden={!isOpen(value)}
    >
      {children}
    </div>
  );
};

export const Accordion = Object.assign(Root, { Item, Trigger, Panel });

export const CompoundDemo = () => (
  <Accordion type="single" defaultValue={["billing"]}>
    {ACCORDION_ITEMS.map((item) => (
      <Accordion.Item key={item.id} value={item.id}>
        <Accordion.Trigger>{item.title}</Accordion.Trigger>
        <Accordion.Panel>{item.body}</Accordion.Panel>
      </Accordion.Item>
    ))}
  </Accordion>
);
