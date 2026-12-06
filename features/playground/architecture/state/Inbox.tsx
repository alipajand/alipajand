"use client";

import {
  createContext,
  memo,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";

import { Button } from "components/hairline/Button/Button";
import { TextField } from "components/hairline/TextField/TextField";
import { INBOX_COPY } from "data/architectureLab/state";
import {
  applyInboxAction,
  type InboxMessage,
  type InboxState,
  rowComponent,
  type StateStrategy,
  unreadCount,
  visibleMessages,
} from "features/playground/architecture/model/renders";
import styles from "features/playground/architecture/Architecture.module.css";
import { useRenderCount } from "features/playground/architecture/state/renderRegistry";

const toggleIn = (messages: readonly InboxMessage[], id: string) =>
  applyInboxAction({ filter: "", messages }, { type: "toggle", id }).messages;

const HeaderView = ({ unread }: { unread: number }) => (
  <div className={styles.inboxHead}>
    <strong>{INBOX_COPY.heading}</strong>
    <span>{INBOX_COPY.unread(unread)}</span>
  </div>
);

const FilterField = ({ value, onChange }: { value: string; onChange: (value: string) => void }) => (
  <TextField
    type="search"
    size="sm"
    label={INBOX_COPY.filter}
    value={value}
    autoComplete="off"
    onChange={(event) => onChange(event.target.value)}
  />
);

const RowView = ({
  message,
  onToggle,
}: {
  message: InboxMessage;
  onToggle: (id: string) => void;
}) => (
  <li className={styles.inboxRow} data-read={message.read ? "" : undefined}>
    <span className={styles.inboxState}>{INBOX_COPY.readState(message.read)}</span>
    <span className={styles.inboxTitle}>{message.title}</span>
    <Button
      size="sm"
      variant="quiet"
      onClick={() => onToggle(message.id)}
      aria-label={INBOX_COPY.toggleName(message.title, message.read)}
    >
      {message.read ? INBOX_COPY.markUnread : INBOX_COPY.markRead}
    </Button>
  </li>
);

const ListView = ({ children, empty }: { children: ReactNode; empty: boolean }) =>
  empty ? (
    <p className={styles.inboxEmpty}>{INBOX_COPY.empty}</p>
  ) : (
    <ul className={styles.inboxList}>{children}</ul>
  );

const FooterView = ({ count, total }: { count: number; total: number }) => (
  <p className={styles.inboxFoot}>{INBOX_COPY.shown(count, total)}</p>
);

type Toggle = (id: string) => void;

const Header = ({ unread }: { unread: number }) => {
  useRenderCount("Header");
  return <HeaderView unread={unread} />;
};

const FilterInput = ({
  filter,
  onFilter,
}: {
  filter: string;
  onFilter: (value: string) => void;
}) => {
  useRenderCount("FilterInput");
  return <FilterField value={filter} onChange={onFilter} />;
};

const Toolbar = ({ filter, onFilter }: { filter: string; onFilter: (value: string) => void }) => {
  useRenderCount("Toolbar");
  return (
    <div className={styles.inboxToolbar}>
      <FilterInput filter={filter} onFilter={onFilter} />
    </div>
  );
};

const Row = ({ message, onToggle }: { message: InboxMessage; onToggle: Toggle }) => {
  useRenderCount(rowComponent(message.id));
  return <RowView message={message} onToggle={onToggle} />;
};

const MessageList = ({
  messages,
  onToggle,
}: {
  messages: readonly InboxMessage[];
  onToggle: Toggle;
}) => {
  useRenderCount("MessageList");
  return (
    <ListView empty={messages.length === 0}>
      {messages.map((message) => (
        <Row key={message.id} message={message} onToggle={onToggle} />
      ))}
    </ListView>
  );
};

const Footer = ({ count, total }: { count: number; total: number }) => {
  useRenderCount("Footer");
  return <FooterView count={count} total={total} />;
};

const LiftedApp = ({ initial }: { initial: InboxState }) => {
  useRenderCount("App");
  const [filter, setFilter] = useState(initial.filter);
  const [messages, setMessages] = useState(initial.messages);
  const visible = visibleMessages({ filter, messages });
  const toggle = (id: string) => setMessages((current) => toggleIn(current, id));
  return (
    <>
      <Header unread={unreadCount({ filter, messages })} />
      <Toolbar filter={filter} onFilter={setFilter} />
      <MessageList messages={visible} onToggle={toggle} />
      <Footer count={visible.length} total={messages.length} />
    </>
  );
};

const LocalFilterInput = () => {
  useRenderCount("FilterInput");
  const [filter, setFilter] = useState("");
  return <FilterField value={filter} onChange={setFilter} />;
};

const LocalToolbar = () => {
  useRenderCount("Toolbar");
  return (
    <div className={styles.inboxToolbar}>
      <LocalFilterInput />
      <p className={styles.inboxNote}>{INBOX_COPY.localNote}</p>
    </div>
  );
};

const LocalApp = ({ initial }: { initial: InboxState }) => {
  useRenderCount("App");
  const [messages, setMessages] = useState(initial.messages);
  const toggle = (id: string) => setMessages((current) => toggleIn(current, id));
  return (
    <>
      <Header unread={unreadCount({ filter: "", messages })} />
      <LocalToolbar />
      <MessageList messages={messages} onToggle={toggle} />
      <Footer count={messages.length} total={messages.length} />
    </>
  );
};

const MemoHeader = memo(Header);
const MemoRow = memo(Row);
const MemoFooter = memo(Footer);
const MemoMessageList = memo(function MemoMessageList({
  messages,
  onToggle,
}: {
  messages: readonly InboxMessage[];
  onToggle: Toggle;
}) {
  useRenderCount("MessageList");
  return (
    <ListView empty={messages.length === 0}>
      {messages.map((message) => (
        <MemoRow key={message.id} message={message} onToggle={onToggle} />
      ))}
    </ListView>
  );
});
const MemoFilterToolbar = memo(function MemoFilterToolbar({
  filter,
  onFilter,
}: {
  filter: string;
  onFilter: (value: string) => void;
}) {
  useRenderCount("Toolbar");
  return (
    <div className={styles.inboxToolbar}>
      <MemoFilterInput filter={filter} onFilter={onFilter} />
    </div>
  );
});
const MemoFilterInput = memo(FilterInput);

const MemoApp = ({ initial }: { initial: InboxState }) => {
  useRenderCount("App");
  const [filter, setFilter] = useState(initial.filter);
  const [messages, setMessages] = useState(initial.messages);
  const visible = useMemo(() => visibleMessages({ filter, messages }), [filter, messages]);
  const toggle = useCallback((id: string) => setMessages((current) => toggleIn(current, id)), []);
  return (
    <>
      <MemoHeader unread={unreadCount({ filter, messages })} />
      <MemoFilterToolbar filter={filter} onFilter={setFilter} />
      <MemoMessageList messages={visible} onToggle={toggle} />
      <MemoFooter count={visible.length} total={messages.length} />
    </>
  );
};

interface InboxContextValue extends InboxState {
  setFilter: (value: string) => void;
  toggle: Toggle;
}

const InboxContext = createContext<InboxContextValue | null>(null);
const useInbox = () => useContext(InboxContext)!;

const ContextHeader = memo(function ContextHeader() {
  useRenderCount("Header");
  const inbox = useInbox();
  return <HeaderView unread={unreadCount(inbox)} />;
});

const ContextFilterInput = memo(function ContextFilterInput() {
  useRenderCount("FilterInput");
  const { filter, setFilter } = useInbox();
  return <FilterField value={filter} onChange={setFilter} />;
});

const ContextToolbar = memo(function ContextToolbar() {
  useRenderCount("Toolbar");
  return (
    <div className={styles.inboxToolbar}>
      <ContextFilterInput />
    </div>
  );
});

const ContextMessageList = memo(function ContextMessageList() {
  useRenderCount("MessageList");
  const inbox = useInbox();
  const visible = visibleMessages(inbox);
  return (
    <ListView empty={visible.length === 0}>
      {visible.map((message) => (
        <MemoRow key={message.id} message={message} onToggle={inbox.toggle} />
      ))}
    </ListView>
  );
});

const ContextFooter = memo(function ContextFooter() {
  useRenderCount("Footer");
  const inbox = useInbox();
  return <FooterView count={visibleMessages(inbox).length} total={inbox.messages.length} />;
});

const ContextApp = ({ initial }: { initial: InboxState }) => {
  useRenderCount("App");
  const [filter, setFilter] = useState(initial.filter);
  const [messages, setMessages] = useState(initial.messages);
  const toggle = useCallback((id: string) => setMessages((current) => toggleIn(current, id)), []);
  const value = useMemo(
    () => ({ filter, messages, setFilter, toggle }),
    [filter, messages, toggle]
  );
  return (
    <InboxContext value={value}>
      <ContextHeader />
      <ContextToolbar />
      <ContextMessageList />
      <ContextFooter />
    </InboxContext>
  );
};

interface InboxStore {
  getState: () => InboxState;
  setFilter: (value: string) => void;
  toggle: Toggle;
  subscribe: (listener: () => void) => () => void;
}

const createInboxStore = (initial: InboxState): InboxStore => {
  let state = initial;
  const listeners = new Set<() => void>();
  const set = (next: InboxState) => {
    state = next;
    listeners.forEach((listener) => listener());
  };
  return {
    getState: () => state,
    setFilter: (value) => set(applyInboxAction(state, { type: "filter", value })),
    toggle: (id) => set(applyInboxAction(state, { type: "toggle", id })),
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
};

const StoreContext = createContext<InboxStore | null>(null);

/** Selectors must return primitives or existing objects, or every store change renders. */
const useSelector = <T,>(select: (state: InboxState) => T): T => {
  const store = useContext(StoreContext)!;
  return useSyncExternalStore(
    store.subscribe,
    () => select(store.getState()),
    () => select(store.getState())
  );
};

const StoreHeader = () => {
  useRenderCount("Header");
  return <HeaderView unread={useSelector(unreadCount)} />;
};

const StoreFilterInput = () => {
  useRenderCount("FilterInput");
  const store = useContext(StoreContext)!;
  return <FilterField value={useSelector((state) => state.filter)} onChange={store.setFilter} />;
};

const StoreToolbar = () => {
  useRenderCount("Toolbar");
  return (
    <div className={styles.inboxToolbar}>
      <StoreFilterInput />
    </div>
  );
};

const StoreRow = memo(function StoreRow({ id }: { id: string }) {
  useRenderCount(rowComponent(id));
  const store = useContext(StoreContext)!;
  const message = useSelector((state) => state.messages.find((entry) => entry.id === id)!);
  return <RowView message={message} onToggle={store.toggle} />;
});

const StoreMessageList = () => {
  useRenderCount("MessageList");
  const ids = useSelector((state) =>
    visibleMessages(state)
      .map((message) => message.id)
      .join(",")
  );
  const list = ids ? ids.split(",") : [];
  return (
    <ListView empty={list.length === 0}>
      {list.map((id) => (
        <StoreRow key={id} id={id} />
      ))}
    </ListView>
  );
};

const StoreFooter = () => {
  useRenderCount("Footer");
  const count = useSelector((state) => visibleMessages(state).length);
  const total = useSelector((state) => state.messages.length);
  return <FooterView count={count} total={total} />;
};

const StoreApp = ({ initial }: { initial: InboxState }) => {
  useRenderCount("App");
  const [store] = useState(() => createInboxStore(initial));
  return (
    <StoreContext value={store}>
      <StoreHeader />
      <StoreToolbar />
      <StoreMessageList />
      <StoreFooter />
    </StoreContext>
  );
};

const EffectMessageList = ({
  filter,
  messages,
  onToggle,
}: {
  filter: string;
  messages: readonly InboxMessage[];
  onToggle: Toggle;
}) => {
  useRenderCount("MessageList");
  const [rows, setRows] = useState(() => visibleMessages({ filter, messages }));
  useEffect(() => {
    // The anti-pattern on show: derived data copied into state after render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRows(visibleMessages({ filter, messages }));
  }, [filter, messages]);
  return (
    <ListView empty={rows.length === 0}>
      {rows.map((message) => (
        <Row key={message.id} message={message} onToggle={onToggle} />
      ))}
    </ListView>
  );
};

const EffectApp = ({ initial }: { initial: InboxState }) => {
  useRenderCount("App");
  const [filter, setFilter] = useState(initial.filter);
  const [messages, setMessages] = useState(initial.messages);
  const toggle = (id: string) => setMessages((current) => toggleIn(current, id));
  const count = visibleMessages({ filter, messages }).length;
  return (
    <>
      <Header unread={unreadCount({ filter, messages })} />
      <Toolbar filter={filter} onFilter={setFilter} />
      <EffectMessageList filter={filter} messages={messages} onToggle={toggle} />
      <Footer count={count} total={messages.length} />
    </>
  );
};

const APPS: Record<StateStrategy, (props: { initial: InboxState }) => React.JSX.Element> = {
  local: LocalApp,
  lifted: LiftedApp,
  memo: MemoApp,
  context: ContextApp,
  store: StoreApp,
  effect: EffectApp,
};

/** The same inbox wired six ways. Each component counts its own commits under its name. */
export const Inbox = ({ strategy, initial }: { strategy: StateStrategy; initial: InboxState }) => {
  const App = APPS[strategy];
  return <App initial={initial} />;
};
