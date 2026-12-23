import { useEffect, useRef } from "react";
import rough from "roughjs";
import type { Drawable } from "roughjs/bin/core";
import { drawFill, strokeReveal, sweepClip } from "~/utils/roughjs/reveal";
import {
  HAND_SIZE,
  SKETCHES,
  type FillPart,
  type SketchFigure,
  type StrokePart,
} from "~/utils/roughjs/specs";

const FIRST_DELAY = 500;
const SWEEP_ANGLE = -40;

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
const ease = (progress: number) =>
  0.5 - Math.cos(clamp01(progress) * Math.PI) / 2;

type PreparedStroke = {
  drawable: Drawable;
  color: string;
  width: number;
  weight: number;
};

type PreparedBeat =
  | { kind: "stroke"; duration: number; parts: PreparedStroke[] }
  | { kind: "fill"; duration: number; layer: HTMLCanvasElement };

type Props = {
  figure: SketchFigure;
};

const HomeSketch = ({ figure }: Props) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hasPlayedOnce = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = HAND_SIZE * dpr;
    canvas.height = HAND_SIZE * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const generator = rough.generator();
    const buildDrawable = (part: StrokePart) =>
      part.shape.kind === "path"
        ? generator.path(part.shape.d, part.options)
        : generator.curve(part.shape.points, part.options);

    const makeFillLayer = (parts: FillPart[]) => {
      const layer = document.createElement("canvas");
      layer.width = HAND_SIZE * dpr;
      layer.height = HAND_SIZE * dpr;
      const layerCtx = layer.getContext("2d");
      if (layerCtx) {
        layerCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        parts.forEach((part) => {
          drawFill(
            layerCtx,
            generator.path(part.clipPath, part.options),
            part.clipPath,
            { color: part.color, width: part.width },
          );
        });
      }
      return layer;
    };

    const spec = SKETCHES[figure];
    const beats: PreparedBeat[] = spec.beats.map((beat) =>
      beat.kind === "stroke"
        ? {
            kind: "stroke",
            duration: beat.duration,
            parts: beat.parts.map((part) => ({
              drawable: buildDrawable(part),
              color: part.color,
              width: part.width,
              weight: part.weight ?? 1,
            })),
          }
        : {
            kind: "fill",
            duration: beat.duration,
            layer: makeFillLayer(beat.parts),
          },
    );
    const totalDuration = beats.reduce((sum, beat) => sum + beat.duration, 0);

    // Only the very first page-load hand waits for the card's fadeIn; every
    // later hover switch starts immediately from a blank canvas.
    const delay =
      !hasPlayedOnce.current && figure === "hand" ? FIRST_DELAY : 0;
    hasPlayedOnce.current = true;

    const draw = (elapsed: number) => {
      ctx.clearRect(0, 0, HAND_SIZE, HAND_SIZE);
      const t = elapsed - delay;
      if (t < 0) return;

      let cursor = 0;
      const progresses = beats.map((beat) => {
        const progress = clamp01((t - cursor) / beat.duration);
        cursor += beat.duration;
        return progress;
      });

      // Fills sit under the ink lines: colour sweeps in beneath the strokes.
      beats.forEach((beat, index) => {
        const progress = progresses[index];
        if (beat.kind !== "fill" || progress <= 0) return;
        ctx.save();
        if (progress < 1) {
          sweepClip(ctx, ease(progress), SWEEP_ANGLE, HAND_SIZE);
        }
        ctx.drawImage(beat.layer, 0, 0, HAND_SIZE, HAND_SIZE);
        ctx.restore();
      });

      beats.forEach((beat, index) => {
        const progress = progresses[index];
        if (beat.kind !== "stroke" || progress <= 0) return;
        const totalWeight = beat.parts.reduce(
          (sum, part) => sum + part.weight,
          0,
        );
        let remaining = ease(progress) * totalWeight;
        for (const part of beat.parts) {
          if (remaining <= 0) break;
          const local = Math.min(1, remaining / part.weight);
          strokeReveal(ctx, part.drawable, local, {
            color: part.color,
            width: part.width,
          });
          remaining -= part.weight;
        }
      });
    };

    let frameId = 0;
    let startTime: number | null = null;

    const frame = (now: number) => {
      if (startTime === null) startTime = now;
      const elapsed = now - startTime;
      draw(elapsed);
      if (elapsed < delay + totalDuration) frameId = requestAnimationFrame(frame);
    };

    frameId = requestAnimationFrame(frame);

    return () => cancelAnimationFrame(frameId);
  }, [figure]);

  return (
    <canvas
      ref={canvasRef}
      width={HAND_SIZE}
      height={HAND_SIZE}
      className="w-60 h-60"
      role="img"
      aria-label={SKETCHES[figure].label}
    />
  );
};

export default HomeSketch;
