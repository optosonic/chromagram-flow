import { Download, Film, Loader2, Monitor } from "lucide-react";
import { cn } from "@/lib/utils";

export default function StageActions({ wide, onWide, onRecord, onStill, recording, video, canRecord, sequence, onCancel }) {
  return (
    <div className="flex flex-col gap-3 border-t border-white/10 pt-3 sm:flex-row sm:items-center sm:justify-between">
      <button
        type="button"
        onClick={onWide}
        className={cn(
          "flex items-center gap-2 self-start rounded-full border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] transition",
          wide
            ? "border-[#ff5e3a] bg-[#ff5e3a]/15 text-[#ffb59f]"
            : "border-white/15 text-white/45 hover:border-white/30 hover:text-white/80",
        )}
      >
        <Monitor className="h-3.5 w-3.5" />
        {wide ? "Back to square" : "Wide 3412 × 1706"}
      </button>

      <div className="flex flex-wrap items-center gap-2">
        {video ? (
          <a
            href={video.url}
            download={video.filename}
            className="flex items-center gap-2 rounded-full border border-[#ff5e3a]/40 bg-[#ff5e3a]/10 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[#ffb59f] transition hover:bg-[#ff5e3a]/20"
          >
            <Film className="h-3.5 w-3.5" /> Save again · {video.size}
          </a>
        ) : null}

        <button
          type="button"
          onClick={onStill}
          disabled={recording}
          className="rounded-full border border-white/15 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-white/55 transition hover:border-white/35 hover:text-white disabled:opacity-40"
        >
          Save frame
        </button>

        <button
          type="button"
          onClick={onRecord}
          disabled={recording || (!canRecord && !sequence)}
          className="flex items-center gap-2 rounded-full bg-[#ff5e3a] px-4 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-black transition hover:bg-[#ff7a5c] disabled:opacity-50"
        >
          {recording ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
          {recording ? "Rendering" : sequence ? "Render PNG frames" : wide ? "Download wide" : "Download 1706²"}
        </button>

        {onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full border border-white/15 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-white/55 transition hover:border-white/35 hover:text-white"
          >
            Stop
          </button>
        ) : null}
      </div>
    </div>
  );
}