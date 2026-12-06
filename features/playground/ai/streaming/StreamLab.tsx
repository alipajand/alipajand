"use client";

import { useEffect, useRef, useState } from "react";

import { Button } from "components/hairline/Button/Button";
import { SegmentedControl } from "components/hairline/SegmentedControl/SegmentedControl";
import { Select } from "components/hairline/Select/Select";
import { announce } from "components/lab/announcer";
import { useClock, useSimulation } from "components/lab/playback";
import { COMMON } from "data/aiLab/lab";
import {
  ANNOUNCE_MODES,
  type AnnounceMode,
  ANSWER_SCRIPT,
  RECOVERY_LABELS,
  STREAM_COPY,
  STREAM_FAULT_LABELS,
} from "data/aiLab/streaming";
import styles from "features/playground/ai/Ai.module.css";
import {
  createStreamSession,
  nextAnnouncement,
  type Recovery,
  type StreamFault,
} from "features/playground/ai/model/stream";
import { StreamView } from "features/playground/ai/streaming/StreamView";
import { useReducedMotion } from "utils/motion/reducedMotion";
import { useMotionPaused } from "utils/motion/motionPreference";
import { createScheduler } from "utils/scheduler";

const FAULTS = Object.keys(STREAM_FAULT_LABELS) as StreamFault[];
const RECOVERIES = Object.keys(RECOVERY_LABELS) as Recovery[];
/** At most one spoken update this often, so a fast stream doesn't cut each sentence off. */
const ANNOUNCE_EVERY_MS = 2500;

const build = (fault: StreamFault, finished: boolean) => () => {
  const scheduler = createScheduler();
  const session = createStreamSession({ scheduler, script: ANSWER_SCRIPT, fault });
  if (finished) {
    session.start();
    scheduler.runAll();
  }
  return {
    scheduler,
    session,
    snapshot: () => ({ ...session.snapshot(), pending: scheduler.pending() }),
  };
};

const StreamLab = () => {
  const [fault, setFault] = useState<StreamFault>("none");
  const [recovery, setRecovery] = useState<Recovery>("resume");
  const [mode, setMode] = useState<AnnounceMode>("sentences");
  const { snapshot, act, reset } = useSimulation(build(fault, true));
  const reducedMotion = useReducedMotion();
  const paused = useMotionPaused();
  const reduced = reducedMotion || paused;
  const spoken = useRef({
    upTo: snapshot.message.text.length,
    at: 0,
    status: snapshot.message.status,
  });

  useClock(snapshot.pending > 0, (ms) => act((model) => model.scheduler.advanceBy(ms)), 50);

  const { message, now } = snapshot;
  useEffect(() => {
    const heard = spoken.current;
    if (message.text.length < heard.upTo) heard.upTo = 0;
    const statusChanged = message.status !== heard.status;
    heard.status = message.status;
    if (statusChanged && message.status === "cancelled")
      return announce(STREAM_COPY.announceStopped);
    if (statusChanged && message.status === "error") return announce(STREAM_COPY.announceLost);
    if (statusChanged && message.status === "waiting") return;
    if (message.status === "done" && statusChanged) {
      const rest = nextAnnouncement(message.text, heard.upTo, true);
      heard.upTo = message.text.length;
      const done = STREAM_COPY.announceDone(message.sources.length);
      return announce(rest ? `${rest.text} ${done}` : done);
    }
    if (message.status !== "streaming") return;
    if (mode === "end") {
      if (statusChanged) announce(STREAM_COPY.announceStart);
      return;
    }
    if (now - heard.at < ANNOUNCE_EVERY_MS && heard.at !== 0) return;
    const next = nextAnnouncement(message.text, heard.upTo, false);
    if (!next) return;
    heard.upTo = next.upTo;
    heard.at = now;
    announce(next.text);
  }, [message, now, mode]);

  const ask = () => {
    spoken.current = { upTo: 0, at: 0, status: "waiting" };
    act((model) => model.session.start());
  };

  const open = message.status === "waiting" || message.status === "streaming";
  const interrupted = message.status === "error" || message.status === "cancelled";

  return (
    <div className={styles.stack}>
      <div className={styles.controlRow}>
        <Select
          label={STREAM_COPY.fault}
          size="sm"
          value={fault}
          options={FAULTS.map((value) => ({ value, label: STREAM_FAULT_LABELS[value] }))}
          onChange={(event) => {
            const next = event.target.value as StreamFault;
            setFault(next);
            spoken.current = { upTo: 0, at: 0, status: "idle" };
            reset(build(next, false));
          }}
        />
        <Select
          label={STREAM_COPY.recovery}
          size="sm"
          value={recovery}
          options={RECOVERIES.map((value) => ({ value, label: RECOVERY_LABELS[value] }))}
          onChange={(event) => setRecovery(event.target.value as Recovery)}
        />
        <SegmentedControl
          legend={STREAM_COPY.announce}
          name="stream-announce"
          size="sm"
          value={mode}
          options={(Object.keys(ANNOUNCE_MODES) as AnnounceMode[]).map((value) => ({
            value,
            label: ANNOUNCE_MODES[value],
          }))}
          onChange={setMode}
        />
      </div>
      <div className={styles.buttonRow}>
        <Button size="sm" variant="solid" disabled={open} onClick={ask}>
          {message.status === "idle" ? STREAM_COPY.ask : STREAM_COPY.askAgain}
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={!open}
          onClick={() => act((model) => model.session.cancel())}
        >
          {COMMON.cancel}
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={!interrupted}
          onClick={() => {
            if (recovery === "restart") spoken.current.upTo = 0;
            announce(STREAM_COPY.announceResumed);
            act((model) => model.session.retry(recovery));
          }}
        >
          {COMMON.retry}
        </Button>
      </div>
      <StreamView snapshot={snapshot} reduced={reduced} />
    </div>
  );
};

export default StreamLab;
