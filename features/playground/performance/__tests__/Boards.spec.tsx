import { act, render } from "@testing-library/react";
import { createRef } from "react";

import {
  predictRenders,
  RENDER_ACTIONS,
  RENDER_VARIANTS,
} from "features/playground/performance/model/renders";
import { BOARDS, type BoardHandle } from "features/playground/performance/rendering/boards";
import {
  CounterContext,
  createCommitCounter,
} from "features/playground/performance/rendering/counter";

describe("render boards", () => {
  for (const variant of RENDER_VARIANTS) {
    for (const action of RENDER_ACTIONS) {
      it(`commits what the model predicts for ${variant} when the ${action} changes`, () => {
        const counter = createCommitCounter();
        const handle = createRef<BoardHandle>();
        const Board = BOARDS[variant];
        render(
          <CounterContext value={counter}>
            <Board work={0} handle={handle} />
          </CounterContext>
        );
        counter.mark();
        act(() => {
          if (action === "parent") handle.current?.rerenderParent();
          else handle.current?.changeItem(4);
        });
        expect(counter.since()).toEqual(predictRenders(variant, action));
      });
    }
  }

  it("writes each component's commit count into the page without rendering again", () => {
    const counter = createCommitCounter();
    const handle = createRef<BoardHandle>();
    const Board = BOARDS.plain;
    const { container } = render(
      <CounterContext value={counter}>
        <Board work={0} handle={handle} />
      </CounterContext>
    );
    act(() => handle.current?.rerenderParent());
    const counts = [...container.querySelectorAll("li [data-count]")].map(
      (element) => element.textContent
    );
    expect(new Set(counts)).toEqual(new Set(["2"]));
    expect(counter.total("summary")).toBe(2);
  });
});
