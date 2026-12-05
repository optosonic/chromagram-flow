import { useCallback, useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import SigilStage from "@/components/chromagram/SigilStage";
import StageShell from "@/components/chromagram/StageShell";
import TransportBar from "@/components/chromagram/TransportBar";
import StageActions from "@/components/chromagram/StageActions";
import SceneTabs from "@/components/chromagram/SceneTabs";
import { SCENES, sceneById } from "@/components/chromagram/scenes";
import { EXPORT_SIZE, WIDE_WIDTH } from "@/components/chromagram/SigilRenderer";
import { recordingSupported, startCanvasRecording } from "@/components/chromagram/recorder";
import { MAX_VIDEO_WIDTH, renderSequence, sequenceSupported } from "@/components/chromagram/sequence";
import { toast } from "sonner";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Chromagram · Intro Sigil" },
      {
        name: "description",
        content: "A 1706 × 1706, 60 fps intro animation for the Chromagram Auditorium.",
      },
    ],
  }),
  component: IntroStudio,
});

function IntroStudio() {
  const stageRef = useRef(null);
  const endRef = useRef(null);
  const [playing, setPlaying] = useState(true);
  const [loop, setLoop] = useState(true);
  const [duration, setDuration] = useState(30);
  const [time, setTime] = useState(0);
  const [wide, setWide] = useState(false);
  const [sceneId, setSceneId] = useState(SCENES[0].id);
  const [recording, setRecording] = useState(false);
  const [video, setVideo] = useState(null);
  const [canRecord, setCanRecord] = useState(false);
  const [progress, setProgress] = useState(null);
  const cancelRef = useRef(false);

  const scene = sceneById(sceneId);
  const stageWidth = scene.width ?? (wide ? WIDE_WIDTH : EXPORT_SIZE);
  const strip = stageWidth > EXPORT_SIZE;
  const stageDims = `${stageWidth} × ${EXPORT_SIZE}`;
  const sceneIndex = Math.max(0, SCENES.findIndex((item) => item.id === sceneId));

  useEffect(() => {
    setCanRecord(recordingSupported());
  }, []);

  const handleEnded = useCallback(() => {
    setPlaying(false);
    if (endRef.current) {
      const resolve = endRef.current;
      endRef.current = null;
      resolve();
    }
  }, []);

  const handleToggle = () => {
    if (!playing && time >= duration - 0.03) {
      stageRef.current?.seek(0);
      setTime(0);
    }
    setPlaying((value) => !value);
  };

  const handleRestart = () => {
    stageRef.current?.seek(0);
    setTime(0);
    setPlaying(true);
  };

  const handleSeek = (value) => {
    stageRef.current?.seek(value);
    setTime(value);
  };

  const handleDuration = (value) => {
    setDuration(value);
    const next = Math.min(time, value);
    stageRef.current?.seek(next);
    setTime(next);
  };

  const handleScene = (id) => {
    setSceneId(id);
    const next = sceneById(id);
    if (next.duration) handleDuration(next.duration);
  };

  const handleSequence = async (stage, canvas) => {
    if (!sequenceSupported()) {
      toast.error("Rendering frames at this size needs Chrome or Edge on a computer.");
      return;
    }
    const folder = await window.showDirectoryPicker({ mode: "readwrite" }).catch((error) => {
      // Closing the folder window is a normal cancel; anything else means the
      // browser refused, which it does when the app runs inside another page.
      if (error.name !== "AbortError") {
        toast.error("The browser blocked the folder picker here. Open the app in its own browser tab and try again.", { duration: 12000 });
      }
      return null;
    });
    if (!folder) return;

    const frames = Math.round(duration * 60);
    cancelRef.current = false;
    setVideo(null);
    setPlaying(false);
    setRecording(true);
    setProgress({ done: 0, frames });
    const written = await renderSequence({
      stage,
      canvas,
      folder,
      name: `chromagram-${scene.id}-${stageWidth}x${EXPORT_SIZE}`,
      frames,
      onProgress: (done) => setProgress({ done, frames }),
      cancelled: () => cancelRef.current,
    });
    setRecording(false);
    setProgress(null);
    stage.seek(0);
    setTime(0);
    if (written === frames) toast.success(`${frames} frames saved to the folder.`);
    else toast(`Stopped after ${written} of ${frames} frames.`);
  };

  const handleRecord = async () => {
    const stage = stageRef.current;
    if (!stage || recording) return;
    const canvas = stage.canvas();
    if (!canvas) return;
    if (stageWidth > MAX_VIDEO_WIDTH) {
      await handleSequence(stage, canvas);
      return;
    }

    setVideo(null);
    setLoop(false);
    setPlaying(false);
    stage.seek(0);
    setTime(0);
    await new Promise((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(resolve));
    });

    const capture = startCanvasRecording(canvas);
    setRecording(true);
    setPlaying(true);
    await new Promise((resolve) => {
      endRef.current = resolve;
    });
    const blob = await capture.stop();
    setRecording(false);
    const url = URL.createObjectURL(blob);
    const filename = `chromagram-${scene.id}-${stageWidth}x${EXPORT_SIZE}-60fps.${capture.extension}`;
    setVideo({ url, filename, size: `${(blob.size / 1048576).toFixed(1)} MB` });
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
  };

  const handleStill = () => {
    const data = stageRef.current?.snapshot();
    if (!data) return;
    const frame = String(Math.floor(time * 60)).padStart(3, "0");
    const link = document.createElement("a");
    link.href = data;
    link.download = `chromagram-${scene.id}-${stageWidth}x${EXPORT_SIZE}-frame-${frame}.png`;
    link.click();
  };

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-black text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_38%,rgba(255,94,58,0.10),transparent_62%)]" />

      <header className="relative z-10 flex items-center justify-between px-5 py-5 md:px-9">
        <div className="flex items-center gap-3">
          <span className="h-2 w-2 rounded-full bg-[#ff5e3a] shadow-[0_0_14px_#ff5e3a]" />
          <div>
            <p className="font-display text-xl leading-none tracking-[0.01em]">Chromagram</p>
            <p className="mt-1.5 font-mono text-[9px] uppercase tracking-[0.34em] text-white/35">
              {scene.label} · {String(sceneIndex + 1).padStart(2, "0")}
            </p>
          </div>
        </div>
        <div className="text-right font-mono text-[9px] uppercase leading-relaxed tracking-[0.26em] text-white/30">
          <p>{stageDims}</p>
          <p className="text-white/20">60 fps · {strip ? "wide master" : "square master"}</p>
        </div>
      </header>

      <main className="relative z-10 flex flex-1 flex-col items-center justify-center gap-4 px-4 py-2">
        <SceneTabs scenes={SCENES} active={sceneId} onChange={handleScene} />
        <StageShell width={strip ? stageWidth : undefined}>
          <SigilStage
            ref={stageRef}
            playing={playing}
            loop={loop}
            duration={duration}
            wide={wide}
            width={scene.width}
            fragment={scene.fragment}
            geometry={scene.geometry}
            diffusion={scene.diffusion}
            detail={scene.detail}
            background={scene.background}
            onTime={setTime}
            onEnded={handleEnded}
            className={strip ? "block h-full w-full" : undefined}
            style={strip ? undefined : { width: "min(58vh, 86vw)", height: "min(58vh, 86vw)" }}
          />
        </StageShell>
        <p className="font-mono text-[9px] uppercase tracking-[0.3em] text-white/25">
          {progress
            ? `rendering frame ${progress.done} of ${progress.frames} · keep this tab open`
            : wide
            ? `${stageDims} · dots bleed past the square`
            : recording
              ? "capturing in real time at 60 fps"
              : "live render · resolution independent"}
        </p>
      </main>

      <footer className="relative z-10 border-t border-white/10 bg-black/70 px-4 py-4 backdrop-blur md:px-9">
        <div className="mx-auto flex max-w-5xl flex-col gap-4">
          <TransportBar
            playing={playing}
            locked={recording}
            time={time}
            duration={duration}
            loop={loop}
            onToggle={handleToggle}
            onRestart={handleRestart}
            onSeek={handleSeek}
            onDuration={handleDuration}
            onLoop={() => setLoop((value) => !value)}
          />
          <StageActions
            wide={wide}
            onWide={() => setWide((value) => !value)}
            onRecord={handleRecord}
            onStill={handleStill}
            recording={recording}
            video={video}
            canRecord={canRecord}
            sequence={stageWidth > MAX_VIDEO_WIDTH}
            onCancel={progress ? () => { cancelRef.current = true; } : undefined}
          />
        </div>
      </footer>
    </div>
  );
}