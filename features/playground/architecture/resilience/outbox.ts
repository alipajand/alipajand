import { OFFLINE_LATENCY_MS } from "data/architectureLab/resilience";
import { createOutbox, type Outbox } from "features/playground/architecture/model/outbox";

export const createListOutbox = (idempotencyKeys: boolean): Outbox =>
  createOutbox({ latencyMs: OFFLINE_LATENCY_MS, idempotencyKeys });

/** One item whose reply is lost on the way back, then the connection returns and it is resent. */
export const lostReplyOutbox = (idempotencyKeys: boolean, label: string): Outbox => {
  const outbox = createListOutbox(idempotencyKeys);
  outbox.add(label);
  outbox.advance(OFFLINE_LATENCY_MS * 0.75);
  outbox.setOnline(false);
  outbox.advance(OFFLINE_LATENCY_MS);
  outbox.setOnline(true);
  return outbox;
};
