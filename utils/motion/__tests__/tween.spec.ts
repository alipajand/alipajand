import { getContinuousHoldCount, getScrollSubscriberCount } from "utils/motion/scrollScheduler";
import { tween } from "utils/motion/tween";

const FRAME = 1000 / 60;

/** requestAnimationFrame driven by hand, with a clock that advances one 60Hz frame per tick. */
const installClock = () => {
  let now = 1000;
  let next = 1;
  const queue = new Map<number, FrameRequestCallback>();
  window.requestAnimationFrame = (callback) => {
    const id = next++;
    queue.set(id, callback);
    return id;
  };
  window.cancelAnimationFrame = (id) => {
    queue.delete(id);
  };
  const tick = (count = 1) => {
    for (let i = 0; i < count; i += 1) {
      now += FRAME;
      const callbacks = Array.from(queue.values());
      queue.clear();
      callbacks.forEach((callback) => callback(now));
    }
  };
  return { tick, pending: () => queue.size };
};

const setHidden = (hidden: boolean) => {
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    get: () => (hidden ? "hidden" : "visible"),
  });
  document.dispatchEvent(new Event("visibilitychange"));
};

let clock: ReturnType<typeof installClock>;

beforeEach(() => {
  clock = installClock();
  setHidden(false);
});

afterEach(() => {
  expect(getScrollSubscriberCount()).toBe(0);
  expect(getContinuousHoldCount()).toBe(0);
});

describe("tween", () => {
  it("should report the end state at once under reduced motion", () => {
    const onUpdate = jest.fn();
    const onComplete = jest.fn();
    const handle = tween({ duration: 400, reducedMotion: true, onUpdate, onComplete });
    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(onUpdate).toHaveBeenCalledWith(1, 1);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(handle.done).toBe(true);
    expect(clock.pending()).toBe(0);
  });

  it("should complete synchronously for a zero duration", () => {
    const onUpdate = jest.fn();
    tween({ duration: 0, onUpdate });
    expect(onUpdate).toHaveBeenCalledWith(1, 1);
  });

  it("should advance on the shared frame loop and release it when done", () => {
    const progress: number[] = [];
    const onComplete = jest.fn();
    const handle = tween({
      duration: 100,
      easing: (t) => t,
      onUpdate: (_, p) => progress.push(p),
      onComplete,
    });
    expect(progress).toEqual([0]);
    expect(getContinuousHoldCount()).toBe(1);

    clock.tick(3);
    expect(progress.at(-1)).toBeCloseTo(0.5, 5);
    expect(onComplete).not.toHaveBeenCalled();

    clock.tick(3);
    expect(progress.at(-1)).toBe(1);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(handle.done).toBe(true);
    expect(clock.pending()).toBe(0);
  });

  it("should hold the start state through the delay", () => {
    const progress: number[] = [];
    tween({ duration: 50, delay: 50, onUpdate: (_, p) => progress.push(p) });
    clock.tick(2);
    expect(progress).toEqual([0]);
    clock.tick(4);
    expect(progress.at(-1)).toBe(1);
  });

  it("should pause while the tab is hidden and carry on where it stopped", () => {
    const progress: number[] = [];
    tween({ duration: 100, easing: (t) => t, onUpdate: (_, p) => progress.push(p) });
    clock.tick(2);
    const before = progress.at(-1);

    setHidden(true);
    expect(clock.pending()).toBe(0);
    clock.tick(30);
    expect(progress.at(-1)).toBe(before);

    setHidden(false);
    clock.tick(1);
    expect(progress.at(-1)).toBeLessThan(1);
    clock.tick(5);
    expect(progress.at(-1)).toBe(1);
  });

  it("should stop without completing on cancel", () => {
    const onUpdate = jest.fn();
    const onComplete = jest.fn();
    const handle = tween({ duration: 200, onUpdate, onComplete });
    clock.tick(1);
    handle.cancel();
    handle.cancel();
    clock.tick(20);
    expect(onComplete).not.toHaveBeenCalled();
    expect(onUpdate).not.toHaveBeenCalledWith(1, 1);
    expect(handle.done).toBe(true);
  });

  it("should jump to the end on finish, once", () => {
    const onUpdate = jest.fn();
    const onComplete = jest.fn();
    const handle = tween({ duration: 200, onUpdate, onComplete });
    handle.finish();
    handle.finish();
    expect(onUpdate).toHaveBeenLastCalledWith(1, 1);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});
