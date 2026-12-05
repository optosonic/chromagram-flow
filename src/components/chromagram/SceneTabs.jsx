import { cn } from "@/lib/utils";

export default function SceneTabs({ scenes, active, onChange }) {
  return (
    <div className="flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-white/10 bg-white/[0.03] p-1">
      {scenes.map((scene, index) => (
        <button
          key={scene.id}
          type="button"
          onClick={() => onChange(scene.id)}
          className={cn(
            "shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] transition",
            active === scene.id
              ? "bg-[#ff5e3a] text-black"
              : "text-white/45 hover:text-white/80",
          )}
        >
          <span className="mr-1.5 text-[9px] opacity-60">{String(index + 1).padStart(2, "0")}</span>
          {scene.label}
        </button>
      ))}
    </div>
  );
}