import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import SigilRenderer from "./SigilRenderer";

const SigilStage = forwardRef(function SigilStage(
  { playing, loop, duration, wide, width, fragment, geometry, diffusion, detail, background, onTime, onEnded, className, style },
  ref,
) {
  const canvasRef = useRef(null);
  const rendererRef = useRef(null);
  const clock = useRef({ time: 0, playing, loop, duration, ended: false, lastReport: 0 });
  const callbacks = useRef({ onTime, onEnded });
  const [error, setError] = useState(null);

  clock.current.playing = playing;
  clock.current.loop = loop;
  clock.current.duration = duration;
  callbacks.current.onTime = onTime;
  callbacks.current.onEnded = onEnded;

  useImperativeHandle(
    ref,
    () => ({
      canvas: () => canvasRef.current,
      seek: (value) => {
        const next = Math.min(Math.max(value, 0), clock.current.duration);
        clock.current.time = next;
        clock.current.ended = false;
        if (rendererRef.current) rendererRef.current.render(next, clock.current.duration);
      },
      snapshot: () => (canvasRef.current ? canvasRef.current.toDataURL("image/png") : null),
    }),
    [],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    let renderer;
    try {
      renderer = new SigilRenderer(canvas, { wide, width, fragment, geometry, diffusion, detail, background });
    } catch (err) {
      setError(err.message || "This browser cannot render the sigil.");
      return undefined;
    }
    rendererRef.current = renderer;
    renderer.render(clock.current.time, clock.current.duration);

    let frame = 0;
    let last = performance.now();

    const tick = (now) => {
      const delta = Math.min((now - last) / 1000, 0.1);
      last = now;
      const state = clock.current;

      if (state.playing) {
        state.time += delta;
        if (state.time >= state.duration) {
          if (state.loop) {
            state.time -= state.duration;
            if (state.time < 0) state.time = 0;
          } else {
            state.time = state.duration;
            if (!state.ended) {
              state.ended = true;
              if (callbacks.current.onEnded) callbacks.current.onEnded();
            }
          }
        }
      }

      renderer.render(state.time, state.duration);

      if (now - state.lastReport > 70) {
        state.lastReport = now;
        if (callbacks.current.onTime) callbacks.current.onTime(state.time);
      }

      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      renderer.dispose();
      rendererRef.current = null;
    };
  }, [wide, width, fragment, geometry, diffusion, detail, background]);

  return (
    <div className="relative">
      <canvas
        ref={canvasRef}
        width={1706}
        height={1706}
        className={className || "block"}
        style={style}
      />
      {error ? (
        <p className="absolute inset-0 flex items-center justify-center px-6 text-center font-mono text-[11px] uppercase tracking-[0.25em] text-white/50">
          {error}
        </p>
      ) : null}
    </div>
  );
});

export default SigilStage;