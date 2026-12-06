import { type EasingFunction, easingFunction } from "utils/motion/interpolate";
import { holdContinuousFrames, subscribeScroll } from "utils/motion/scrollScheduler";
import type { EasingToken } from "utils/motion/tokens";

const FRAME_MS = 1000 / 60;

export interface TweenOptions {
  /** Length in ms; use DURATION from utils/motion/tokens. */
  duration: number;
  easing?: EasingToken | EasingFunction;
  delay?: number;
  /** Jump straight to the end state; pass useMotion's `reducedMotion`. */
  reducedMotion?: boolean;
  onUpdate: (eased: number, progress: number) => void;
  onComplete?: () => void;
}

export interface Tween {
  /** Stops where it is; onComplete does not run. */
  cancel: () => void;
  /** Jumps to the end state and completes now. */
  finish: () => void;
  readonly done: boolean;
}

/**
 * A one-shot animation on the shared frame loop (utils/motion/scrollScheduler), so it never
 * adds a second requestAnimationFrame loop. Time advances in frames the page actually drew: the
 * scheduler stops in hidden tabs, and a long gap counts as one frame, so a tween in a
 * background tab pauses and resumes instead of jumping. With reduced motion, or a duration of
 * 0, it reports the end state synchronously.
 */
export const tween = ({
  duration,
  easing = "standard",
  delay = 0,
  reducedMotion = false,
  onUpdate,
  onComplete,
}: TweenOptions): Tween => {
  const ease = easingFunction(easing);
  let done = false;
  let elapsed = 0;
  let unsubscribe: (() => void) | null = null;
  let release: (() => void) | null = null;

  const stop = () => {
    done = true;
    unsubscribe?.();
    release?.();
    unsubscribe = null;
    release = null;
  };

  const complete = () => {
    if (done) return;
    stop();
    onUpdate(1, 1);
    onComplete?.();
  };

  const handle: Tween = {
    cancel: () => {
      if (!done) stop();
    },
    finish: complete,
    get done() {
      return done;
    },
  };

  if (reducedMotion || duration <= 0) {
    complete();
    return handle;
  }

  onUpdate(ease(0), 0);
  release = holdContinuousFrames();
  unsubscribe = subscribeScroll(({ step }) => {
    if (done) return;
    elapsed += step * FRAME_MS;
    const progress = Math.min(1, Math.max(0, (elapsed - delay) / duration));
    if (progress >= 1) {
      complete();
      return;
    }
    if (elapsed >= delay) onUpdate(ease(progress), progress);
  });
  return handle;
};
