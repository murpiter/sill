import { useEffect, useRef, useState } from "react";
import { createStage, timeOfDay } from "@sill/scenes";
import type { Scene } from "./scenes";

/** The painting with its living layers; a still image when canvas or motion is unavailable. */
export function SceneCanvas({ scene }: { scene: Scene }) {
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
    const img = new Image();
    img.onload = () => {
      if (stopped) return;
      const stage = createStage(ctx, img, scene.layers, timeOfDay(new Date()));
      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const start = performance.now();
      const draw = (now: number) => {
        const h = Math.round(Math.min(canvas.clientHeight * devicePixelRatio, img.naturalHeight));
        if (h === 0) {
          frame = requestAnimationFrame(draw);
          return;
        }
        const w = Math.round((h * img.naturalWidth) / img.naturalHeight);
        if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
        stage.frame((now - start) / 1000);
        if (!reduce) frame = requestAnimationFrame(draw);
      };
      frame = requestAnimationFrame(draw);
    };
    img.onerror = () => setStill(true);
    img.src = scene.image;
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
    };
  }, [scene]);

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
