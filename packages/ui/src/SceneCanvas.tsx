import { useEffect, useRef, useState } from "react";
import { createStage, seeded, timeOfDay } from "@sill/scenes";
import type { Painting } from "./scenes";

interface Props {
  scene: Painting;
  /** `performance.now()` the layers' clock counts from; defaults to when the painting loads. */
  since?: number;
  /** Keeps the living layers in place when the painting changes; random when left out. */
  seed?: number;
}

/** The painting with its living layers; a still image when canvas or motion is unavailable. */
export function SceneCanvas({ scene, since, seed }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [still, setStill] = useState(false);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) {
      setStill(true);
      return;
    }

    let frame = 0;
    let stopped = false;
    let resize: ResizeObserver | undefined;
    const img = new Image();
    img.onload = () => {
      if (stopped) return;
      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const stage = createStage(ctx, img, scene.layers, timeOfDay(new Date()), seed === undefined ? Math.random : seeded(seed), reduce);
      const start = since ?? performance.now();
      const next = () => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(draw);
      };
      const draw = (now: number) => {
        if (stopped) return;
        const cover = Math.max(canvas.clientHeight, (canvas.clientWidth * img.naturalHeight) / img.naturalWidth);
        const h = Math.round(Math.min(cover * devicePixelRatio, img.naturalHeight));
        if (h === 0) return reduce ? undefined : next();
        const w = Math.round((h * img.naturalWidth) / img.naturalHeight);
        if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
        stage.frame(reduce ? 0 : (now - start) / 1000);
        if (!reduce) next();
      };
      if (!reduce) return next();
      // A still painting is redrawn only when its size changes; the observer also fires once on start.
      resize = new ResizeObserver(next);
      try {
        resize.observe(canvas, { box: "device-pixel-content-box" });
      } catch {
        resize.observe(canvas);
      }
    };
    img.onerror = () => setStill(true);
    img.src = scene.image;
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      resize?.disconnect();
    };
  }, [scene, since, seed]);

  const position = { objectPosition: `${(scene.focus ?? 0.5) * 100}% 50%` };

  return (
    <figure className="scene">
      {still ? (
        <img src={scene.image} alt={scene.alt} style={position} />
      ) : (
        <canvas ref={ref} role="img" aria-label={scene.alt} style={position} />
      )}
    </figure>
  );
}
