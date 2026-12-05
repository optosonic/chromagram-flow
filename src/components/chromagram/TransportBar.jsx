import { Pause, Play, Repeat, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

const DURATIONS = [4, 6, 8, 12, 30, 60];

const format = (value) => {
  const safe = Number.isFinite(value) ? Math.max(value, 0) : 0;
  const whole = Math.floor(safe);
  const frames = Math.floor((safe - whole) * 60);
  const minutes = String(Math.floor(whole / 60)).padStart(2, "0");
  const seconds = String(whole % 60).padStart(2, "0");
  return `${minutes}:${seconds}.${String(frames).padStart(2, "0")}`;
};

export default function TransportBar({
  playing,
  locked,
  time,
  duration,
  loop,
  onToggle,
  onRestart,
  onSeek,
  onDuration,
  onLoop,
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onToggle}
          disabled={locked}
          aria-label={playing ? "Pause" : "Play"}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#ff5e3a] text-black transition hover:bg-[#ff7a5c] disabled:opacity-40"
        >
          {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 translate-x-[1px]" />}
        </button>
        <button
          type="button"
          onClick={onRestart}
          disabled={locked}
          aria-label="Restart"
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/15 text-white/60 transition hover:border-white/40 hover:text-white disabled:opacity-40"
        >
          <RotateCcw className="h-4 w-4" />
        </button>

        <div className="min-w-0 flex-1">
          <input
            type="range"
            min={0}
            max={duration}
            step={0.01}
            value={Math.min(time, duration)}
            disabled={locked}
            onChange={(event) => onSeek(Number.parseFloat(event.target.value))}
            aria-label="Timeline"
            className="sigil-range h-1 w-full cursor-pointer appearance-none rounded-full bg-white/15"
          />
          <div className="mt-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.22em] text-white/35">
            <span>
              {format(time)} / {format(duration)}
            </span>
            <span className="hidden sm:inline">
              60 fps · frame {String(Math.floor(time * 60)).padStart(3, "0")}
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-[9px] uppercase tracking-[0.3em] text-white/30">Length</span>
        {DURATIONS.map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => onDuration(value)}
            disabled={locked}
            className={cn(
              "rounded-full border px-3 py-1 font-mono text-[10px] tracking-[0.16em] transition disabled:opacity-40",
              duration === value
                ? "border-[#ff5e3a] bg-[#ff5e3a]/15 text-[#ffb59f]"
                : "border-white/15 text-white/45 hover:border-white/30 hover:text-white/80",
            )}
          >
            {value}s
          </button>
        ))}
        <button
          type="button"
          onClick={onLoop}
          disabled={locked}
          className={cn(
            "ml-auto flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] transition disabled:opacity-40",
            loop
              ? "border-[#ff5e3a] bg-[#ff5e3a]/15 text-[#ffb59f]"
              : "border-white/15 text-white/45 hover:border-white/30 hover:text-white/80",
          )}
        >
          <Repeat className="h-3 w-3" /> Loop
        </button>
      </div>
    </div>
  );
}