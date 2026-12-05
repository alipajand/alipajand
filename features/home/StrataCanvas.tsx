"use client";

import { type CSSProperties, useRef } from "react";

import styles from "features/home/HomeStrata.module.css";
import type { StrataLayer } from "utils/homepage";
import { clamp, fitCanvas } from "utils/motion/canvas";
import { createEasedPointer } from "utils/motion/easedPointer";
import { useMotion } from "utils/motion/useMotion";
import { canvasPalette } from "utils/theme/palette";

interface StrataCanvasProps {
  layers: readonly StrataLayer[];
  caption: string;
  depthLabel: string;
}

const REST_POINTER = 0.62;
const pad = (index: number) => String(index + 1).padStart(2, "0");

const readoutText = (depthLabel: string, layers: readonly StrataLayer[], active: number) =>
  `${depthLabel} ${pad(active)} / ${pad(layers.length - 1)} · ${layers[active].name}`;

/**
 * The layers are server-rendered HTML, so the figure reads the same without JavaScript; the
 * canvas behind them only adds the wave lines and the probe, which descends as the page scrolls
 * and lights the layer it has reached.
 */
export const StrataCanvas = ({ layers, caption, depthLabel }: StrataCanvasProps) => {
  const ref = useRef<HTMLElement>(null);

  useMotion(ref, ({ element, reducedMotion, theme }) => {
    const { line: LINE, lineRgb: LINE_RGB } = canvasPalette(theme);
    const canvasEl = element.querySelector("canvas");
    const readoutEl = element.querySelector<HTMLElement>("[data-readout]");
    const hero = element.parentElement;
    if (!canvasEl || !readoutEl || !hero) return;
    const canvas: HTMLCanvasElement = canvasEl;
    const readout: HTMLElement = readoutEl;
    const rows = Array.from(element.querySelectorAll<HTMLElement>("[data-layer]"));

    let scrollY = window.scrollY;
    let active = -1;

    const depth = () => {
      if (reducedMotion) return 0.97;
      const box = hero.getBoundingClientRect();
      const vh = window.innerHeight;
      return clamp(0.08 + (-box.top + vh * 0.25) / (box.height + vh * 0.1), 0.08, 0.97);
    };

    const light = (next: number) => {
      if (next === active) return;
      active = next;
      rows.forEach((row, index) => row.toggleAttribute("data-active", index === next));
      readout.textContent = readoutText(depthLabel, layers, next);
    };

    function draw() {
      const surface = fitCanvas(canvas);
      if (!surface) return;
      const { ctx, w, h } = surface;
      ctx.clearRect(0, 0, w, h);
      const n = layers.length;
      const bandH = h / n;
      const px = w * pointer.x;
      const tipY = 8 + depth() * (h - 22);
      const current = clamp(Math.floor(tipY / bandH), 0, n - 1);
      const density = w < 520 ? 0.6 : 1;

      for (let i = 0; i < n; i++) {
        const top = i * bandH;
        const reached = tipY >= top;
        const lines = Math.max(3, Math.round((3 + i * 1.6) * density));
        const amp = Math.min(3 + i * 1.8, bandH * 0.18);
        const freq = 0.006 + i * 0.0016;
        const drift = scrollY * (0.35 - i * 0.05);
        for (let j = 0; j < lines; j++) {
          const base = top + ((j + 0.5) * bandH) / lines;
          ctx.beginPath();
          for (let x = 0; x <= w + 8; x += 8) {
            const dx = x - px;
            const part = reached
              ? Math.exp(-(dx * dx) / (2 * 26 * 26)) *
                Math.max(0, 1 - Math.abs(base - tipY) / (bandH * 1.2)) *
                12 *
                Math.sign(base - tipY || 1)
              : 0;
            const y = base + Math.sin((x + drift) * freq + j * 0.9) * amp + part;
            if (x) ctx.lineTo(x, y);
            else ctx.moveTo(x, y);
          }
          ctx.strokeStyle = `rgba(${LINE_RGB},${i === current ? 0.8 : reached ? 0.4 : 0.18})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }

      ctx.strokeStyle = `rgba(${LINE_RGB},1)`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, tipY);
      ctx.stroke();
      ctx.fillStyle = `rgba(${LINE_RGB},.16)`;
      ctx.beginPath();
      ctx.arc(px, tipY, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = LINE;
      ctx.beginPath();
      ctx.moveTo(px, tipY + 8);
      ctx.lineTo(px - 6, tipY - 2);
      ctx.lineTo(px + 6, tipY - 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = `rgba(${LINE_RGB},.8)`;
      ctx.lineWidth = 1;
      for (let y = 20; y < tipY - 10; y += 20) {
        ctx.beginPath();
        ctx.moveTo(px - 4, y);
        ctx.lineTo(px + 4, y);
        ctx.stroke();
      }

      light(current);
    }

    const pointer = createEasedPointer(draw, { x: REST_POINTER });
    const onPointerMove = (event: PointerEvent) => {
      const box = element.getBoundingClientRect();
      pointer.follow(clamp((event.clientX - box.left) / box.width, 0.3, 0.92));
    };
    const onPointerLeave = () => pointer.follow(REST_POINTER);
    if (!reducedMotion) {
      element.addEventListener("pointermove", onPointerMove);
      element.addEventListener("pointerleave", onPointerLeave);
    }
    element.setAttribute("data-drawn", "");

    return {
      onResize: draw,
      onScroll: reducedMotion
        ? undefined
        : (frame) => {
            scrollY = frame.y;
            draw();
          },
      destroy: () => {
        pointer.stop();
        element.removeEventListener("pointermove", onPointerMove);
        element.removeEventListener("pointerleave", onPointerLeave);
        element.removeAttribute("data-drawn");
        rows.forEach((row, index) => row.toggleAttribute("data-active", index === 0));
        readout.textContent = readoutText(depthLabel, layers, 0);
      },
    };
  });

  return (
    <figure
      ref={ref}
      className={styles.strata}
      style={{ "--layers": layers.length } as CSSProperties}
      aria-labelledby="strata-caption"
    >
      <canvas className={styles.canvas} aria-hidden="true" />
      <figcaption id="strata-caption" className={styles.caption}>
        {caption}
      </figcaption>
      <ol className={styles.layers}>
        {layers.map((layer, index) => (
          <li
            key={index}
            className={styles.layer}
            data-layer=""
            data-active={index === 0 ? "" : undefined}
          >
            <span className={styles.chip}>
              <span className={styles.name}>
                [{pad(index)}] {layer.name}
              </span>
              <span className={styles.stack}>{layer.stack}</span>
              <span className={styles.work}>{layer.work.join(" · ")}</span>
            </span>
          </li>
        ))}
      </ol>
      <p className={styles.readout} aria-hidden="true" data-readout="">
        {readoutText(depthLabel, layers, 0)}
      </p>
    </figure>
  );
};
