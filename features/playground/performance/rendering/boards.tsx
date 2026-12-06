"use client";

import {
  createContext,
  type CSSProperties,
  memo,
  type ReactNode,
  type Ref,
  useCallback,
  useContext,
  useEffect,
  useImperativeHandle,
  useState,
  useSyncExternalStore,
} from "react";

import { VisuallyHidden } from "components/hairline/VisuallyHidden/VisuallyHidden";
import { RENDER_COPY } from "data/performanceLab/rendering";
import { CELL_COUNT, type RenderVariant } from "features/playground/performance/model/renders";
import styles from "features/playground/performance/Performance.module.css";
import { useCommitCount } from "features/playground/performance/rendering/counter";

export interface Item {
  id: number;
  done: boolean;
}

export interface BoardHandle {
  rerenderParent: () => void;
  changeItem: (id: number) => void;
}

interface BoardProps {
  work: number;
  handle: Ref<BoardHandle>;
}

const initialItems = (): Item[] =>
  Array.from({ length: CELL_COUNT }, (_, id) => ({ id, done: id % 3 === 0 }));

/** Replaces one item and keeps every other item's identity, as an immutable update should. */
const toggleAt = (items: readonly Item[], id: number): Item[] =>
  items.map((item) => (item.id === id ? { ...item, done: !item.done } : item));

const countDone = (items: readonly Item[]) => items.filter((item) => item.done).length;

/** Deterministic busy work standing in for an expensive render. */
const spin = (iterations: number): number => {
  let value = 0;
  for (let index = 0; index < iterations; index += 1) value = (value * 31 + index) % 1_000_003;
  return value;
};

interface CellProps {
  item: Item;
  work: number;
  onToggle: (id: number) => void;
  style?: CSSProperties;
}

const CellBody = ({ item, work, onToggle, style }: CellProps) => {
  const ref = useCommitCount<HTMLButtonElement>(`cell-${item.id}`);
  spin(work);
  return (
    <li className={styles.cellItem}>
      <button
        ref={ref}
        type="button"
        tabIndex={-1}
        className={styles.cell}
        aria-pressed={item.done}
        style={style}
        onClick={() => onToggle(item.id)}
      >
        <VisuallyHidden>{RENDER_COPY.cellName(item.id, item.done)}</VisuallyHidden>
        <span data-count="">0</span>
      </button>
    </li>
  );
};

const MemoCell = memo(CellBody);

const Summary = ({ done }: { done: number }) => {
  const ref = useCommitCount<HTMLParagraphElement>("summary");
  return (
    <p ref={ref} className={styles.boardSummary}>
      {RENDER_COPY.summaryText(done, CELL_COUNT)}
      <span className={styles.summaryCount}>
        {RENDER_COPY.summaryCommits}
        <span data-count="">0</span>
      </span>
    </p>
  );
};

const Grid = ({ children, summary }: { children: ReactNode; summary: ReactNode }) => {
  const ref = useCommitCount<HTMLDivElement>("board");
  return (
    <div ref={ref} className={styles.board}>
      <ol className={styles.cells} aria-label={RENDER_COPY.gridLabel}>
        {children}
      </ol>
      {summary}
    </div>
  );
};

const useBoardState = (handle: Ref<BoardHandle>) => {
  const [, setTick] = useState(0);
  const [items, setItems] = useState(initialItems);
  const toggle = useCallback((id: number) => setItems((current) => toggleAt(current, id)), []);
  useImperativeHandle(handle, () => ({
    rerenderParent: () => setTick((tick) => tick + 1),
    changeItem: toggle,
  }));
  return { items, toggle };
};

const PlainBoard = ({ work, handle }: BoardProps) => {
  const { items, toggle } = useBoardState(handle);
  return (
    <Grid summary={<Summary done={countDone(items)} />}>
      {items.map((item) => (
        <CellBody key={item.id} item={item} work={work} onToggle={toggle} />
      ))}
    </Grid>
  );
};

const MemoUnstableBoard = ({ work, handle }: BoardProps) => {
  const { items, toggle } = useBoardState(handle);
  return (
    <Grid summary={<Summary done={countDone(items)} />}>
      {items.map((item) => (
        <MemoCell
          key={item.id}
          item={item}
          work={work}
          onToggle={(id) => toggle(id)}
          style={{ order: item.id }}
        />
      ))}
    </Grid>
  );
};

const MemoStableBoard = ({ work, handle }: BoardProps) => {
  const { items, toggle } = useBoardState(handle);
  return (
    <Grid summary={<Summary done={countDone(items)} />}>
      {items.map((item) => (
        <MemoCell key={item.id} item={item} work={work} onToggle={toggle} />
      ))}
    </Grid>
  );
};

interface BoardValue {
  items: readonly Item[];
  tick: number;
  toggle: (id: number) => void;
}

const BoardContext = createContext<BoardValue | null>(null);

const ObjectContextCell = memo(({ id, work }: { id: number; work: number }) => {
  const value = useContext(BoardContext)!;
  return <CellBody item={value.items[id]} work={work} onToggle={value.toggle} />;
});

const ObjectContextSummary = memo(() => {
  const value = useContext(BoardContext)!;
  return <Summary done={countDone(value.items)} />;
});

const ContextObjectBoard = ({ work, handle }: BoardProps) => {
  const [tick, setTick] = useState(0);
  const [items, setItems] = useState(initialItems);
  const toggle = useCallback((id: number) => setItems((current) => toggleAt(current, id)), []);
  useImperativeHandle(handle, () => ({
    rerenderParent: () => setTick((current) => current + 1),
    changeItem: toggle,
  }));
  return (
    <BoardContext value={{ items, tick, toggle }}>
      <Grid summary={<ObjectContextSummary />}>
        {items.map((item) => (
          <ObjectContextCell key={item.id} id={item.id} work={work} />
        ))}
      </Grid>
    </BoardContext>
  );
};

const ItemsContext = createContext<readonly Item[]>([]);
const ToggleContext = createContext<(id: number) => void>(() => undefined);

const SplitContextCell = memo(({ id, work }: { id: number; work: number }) => {
  const items = useContext(ItemsContext);
  const toggle = useContext(ToggleContext);
  return <CellBody item={items[id]} work={work} onToggle={toggle} />;
});

const SplitContextSummary = memo(() => <Summary done={countDone(useContext(ItemsContext))} />);

const ContextSplitBoard = ({ work, handle }: BoardProps) => {
  const { items, toggle } = useBoardState(handle);
  return (
    <ToggleContext value={toggle}>
      <ItemsContext value={items}>
        <Grid summary={<SplitContextSummary />}>
          {items.map((item) => (
            <SplitContextCell key={item.id} id={item.id} work={work} />
          ))}
        </Grid>
      </ItemsContext>
    </ToggleContext>
  );
};

interface ItemStore {
  subscribe: (listener: () => void) => () => void;
  item: (id: number) => Item;
  done: () => number;
  toggle: (id: number) => void;
}

const createItemStore = (): ItemStore => {
  let items = initialItems();
  const listeners = new Set<() => void>();
  return {
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    item: (id) => items[id],
    done: () => countDone(items),
    toggle: (id) => {
      items = toggleAt(items, id);
      listeners.forEach((listener) => listener());
    },
  };
};

const StoreContext = createContext<ItemStore | null>(null);

const SelectorCell = memo(({ id, work }: { id: number; work: number }) => {
  const store = useContext(StoreContext)!;
  const item = useSyncExternalStore(
    store.subscribe,
    () => store.item(id),
    () => store.item(id)
  );
  return <CellBody item={item} work={work} onToggle={store.toggle} />;
});

const SelectorSummary = memo(() => {
  const store = useContext(StoreContext)!;
  return <Summary done={useSyncExternalStore(store.subscribe, store.done, store.done)} />;
});

const SelectorBoard = ({ work, handle }: BoardProps) => {
  const [store] = useState(createItemStore);
  const [, setTick] = useState(0);
  useImperativeHandle(handle, () => ({
    rerenderParent: () => setTick((tick) => tick + 1),
    changeItem: store.toggle,
  }));
  return (
    <StoreContext value={store}>
      <Grid summary={<SelectorSummary />}>
        {Array.from({ length: CELL_COUNT }, (_, id) => (
          <SelectorCell key={id} id={id} work={work} />
        ))}
      </Grid>
    </StoreContext>
  );
};

const EffectSummary = ({ items }: { items: readonly Item[] }) => {
  const [done, setDone] = useState(() => countDone(items));
  useEffect(() => {
    // The second commit this causes is what the variant demonstrates.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDone(countDone(items));
  }, [items]);
  return <Summary done={done} />;
};

const DerivedEffectBoard = ({ work, handle }: BoardProps) => {
  const { items, toggle } = useBoardState(handle);
  return (
    <Grid summary={<EffectSummary items={items} />}>
      {items.map((item) => (
        <MemoCell key={item.id} item={item} work={work} onToggle={toggle} />
      ))}
    </Grid>
  );
};

const DerivedRenderBoard = MemoStableBoard;

export const BOARDS: Record<RenderVariant, (props: BoardProps) => ReactNode> = {
  plain: PlainBoard,
  "memo-unstable": MemoUnstableBoard,
  "memo-stable": MemoStableBoard,
  "context-object": ContextObjectBoard,
  "context-split": ContextSplitBoard,
  selector: SelectorBoard,
  "derived-effect": DerivedEffectBoard,
  "derived-render": DerivedRenderBoard,
};
