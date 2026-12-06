"use client";

import { type CSSProperties, type ImgHTMLAttributes, useRef, useState } from "react";

import { Badge } from "components/hairline/Badge/Badge";
import { Dialog } from "components/hairline/Dialog/Dialog";
import styles from "components/hairline/ScreenshotFrame/ScreenshotFrame.module.css";
import { clamp } from "utils/motion/canvas";
import { createEasedPointer, type EasedPointer } from "utils/motion/easedPointer";
import { useMotion } from "utils/motion/useMotion";

export interface ScreenshotWindowProps {
  /** Attributes for the optimized image, resolved on the server by getImageProps. */
  image: ImgHTMLAttributes<HTMLImageElement>;
  width: number;
  height: number;
  captionLead: string;
  captionBody?: string;
  host: string;
  provenance?: string;
  trimTop?: number;
  layout?: "stacked" | "side";
  tilt?: boolean;
  enlargeLabel?: string;
  closeLabel?: string;
}

const trimStop = (text: string) => text.replace(/\.$/, "");

const DIALOG_IMAGE_SIZES = "(max-width: 937px) 900px, (min-width: 1667px) 1600px, 96vw";

const POINTER_EASE = 0.08;
const tiltTransform = (flatness: number, x: number, y: number) =>
  `rotateX(${((1 - flatness) * 14 - y * 4).toFixed(2)}deg) rotateY(${(x * 5).toFixed(2)}deg) scale(${(0.94 + flatness * 0.06).toFixed(3)})`;

export const ScreenshotWindow = ({
  image,
  width,
  height,
  captionLead,
  captionBody,
  host,
  provenance,
  trimTop = 0,
  layout = "stacked",
  tilt = false,
  enlargeLabel = "Enlarge",
  closeLabel = "Close",
}: ScreenshotWindowProps) => {
  const windowRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);
  const [enlarged, setEnlarged] = useState(false);
  const title = trimStop(captionLead);

  useMotion(
    windowRef,
    ({ element, reducedMotion, idleMotion }) => {
      if (reducedMotion) return;
      let flatness = 0;
      let pointer: EasedPointer | null = null;
      const target = { x: 0, y: 0 };
      const onMove = (event: PointerEvent) => {
        const box = element.getBoundingClientRect();
        target.x = (event.clientX - box.left) / box.width - 0.5;
        target.y = (event.clientY - box.top) / box.height - 0.5;
        pointer?.follow(target.x, target.y);
      };
      const onLeave = () => {
        target.x = 0;
        target.y = 0;
        pointer?.follow(0, 0);
      };
      element.addEventListener("pointermove", onMove);
      element.addEventListener("pointerleave", onLeave);
      const listeners = () => {
        element.removeEventListener("pointermove", onMove);
        element.removeEventListener("pointerleave", onLeave);
        element.style.transform = "";
      };

      if (idleMotion) {
        const eased = { x: 0, y: 0 };
        return {
          onFrame: ({ y, vh, step }) => {
            flatness = clamp(y / (vh * 0.55), 0, 1);
            const ease = Math.min(1, POINTER_EASE * step);
            eased.x += (target.x - eased.x) * ease;
            eased.y += (target.y - eased.y) * ease;
            element.style.transform = tiltTransform(flatness, eased.x, eased.y);
          },
          destroy: listeners,
        };
      }

      const apply = () => {
        element.style.transform = tiltTransform(flatness, eased.x, eased.y);
      };
      const eased = createEasedPointer(apply, { smoothing: POINTER_EASE });
      pointer = eased;
      return {
        onScroll: ({ y, vh }) => {
          flatness = clamp(y / (vh * 0.55), 0, 1);
          apply();
        },
        destroy: () => {
          eased.stop();
          listeners();
        },
      };
    },
    { enabled: tilt }
  );

  const cropStyle = trimTop
    ? ({
        aspectRatio: `${width} / ${height - trimTop}`,
        "--trim": `${((-trimTop / width) * 100).toFixed(4)}%`,
      } as CSSProperties)
    : undefined;
  const imageStyle: CSSProperties = { ...image.style, aspectRatio: `${width} / ${height}` };

  return (
    <figure className={layout === "side" ? `${styles.shot} ${styles.side}` : styles.shot}>
      <div ref={windowRef} className={tilt ? `${styles.window} ${styles.tilted}` : styles.window}>
        <div className={styles.bar} aria-hidden="true">
          <i />
          <i />
          <i />
          <span>{host}</span>
          <b>{title}</b>
        </div>
        <button
          ref={openerRef}
          type="button"
          className={styles.open}
          aria-label={`${enlargeLabel}: ${title}`}
          aria-haspopup="dialog"
          onClick={() => setEnlarged(true)}
        >
          <span className={trimTop ? styles.crop : undefined} style={cropStyle}>
            {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- getImageProps supplies the optimized srcset and the alt text */}
            <img {...image} style={imageStyle} />
          </span>
        </button>
      </div>
      <figcaption>
        <b>{captionLead}</b>
        {captionBody ? ` ${captionBody}` : null}
        {provenance ? (
          <>
            {" "}
            <Badge className={styles.provenance}>{provenance}</Badge>
          </>
        ) : null}
      </figcaption>
      <Dialog
        open={enlarged}
        onClose={() => setEnlarged(false)}
        title={title}
        closeLabel={closeLabel}
        returnFocusRef={openerRef}
        size="wide"
      >
        <div className={styles.dialogImage} tabIndex={0}>
          {enlarged ? (
            // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- the same optimized candidates, chosen for the dialog's width
            <img
              {...image}
              sizes={DIALOG_IMAGE_SIZES}
              loading={undefined}
              style={{ ...image.style, "--natural-width": `${width}px` } as CSSProperties}
            />
          ) : null}
        </div>
      </Dialog>
    </figure>
  );
};
