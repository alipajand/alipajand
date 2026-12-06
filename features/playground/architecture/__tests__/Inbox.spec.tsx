import { act, fireEvent, render, screen } from "@testing-library/react";

import { INBOX_COPY, INBOX_MESSAGES } from "data/architectureLab/state";
import {
  type InboxAction,
  predictRenders,
  STATE_STRATEGIES,
  type StateStrategy,
} from "features/playground/architecture/model/renders";
import { Inbox } from "features/playground/architecture/state/Inbox";
import {
  createRenderRegistry,
  RenderRegistryContext,
} from "features/playground/architecture/state/renderRegistry";

const INITIAL = { filter: "", messages: INBOX_MESSAGES };

const ACTIONS: readonly { name: string; action: InboxAction; perform: () => void }[] = [
  {
    name: "typing in the filter",
    action: { type: "filter", value: "F" },
    perform: () =>
      fireEvent.change(screen.getByRole("searchbox", { name: INBOX_COPY.filter }), {
        target: { value: "F" },
      }),
  },
  {
    name: "marking a message read",
    action: { type: "toggle", id: "2" },
    perform: () =>
      fireEvent.click(
        screen.getByRole("button", {
          name: INBOX_COPY.toggleName(INBOX_MESSAGES[1].title, INBOX_MESSAGES[1].read),
        })
      ),
  },
];

const measure = (strategy: StateStrategy, perform: () => void) => {
  const registry = createRenderRegistry();
  render(
    <RenderRegistryContext value={registry}>
      <Inbox strategy={strategy} initial={INITIAL} />
    </RenderRegistryContext>
  );
  act(() => registry.mark());
  perform();
  return registry.getSnapshot().last;
};

describe("Inbox render counts", () => {
  for (const strategy of STATE_STRATEGIES) {
    for (const { name, action, perform } of ACTIONS) {
      it(`matches the model for ${strategy} state when ${name}`, () => {
        const measured = measure(strategy, perform);
        const predicted = predictRenders(strategy, INITIAL, action);
        expect(Object.fromEntries(measured)).toEqual(Object.fromEntries(predicted));
      });
    }
  }
});
