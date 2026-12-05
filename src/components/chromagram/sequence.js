// Browser video encoders cannot produce a picture wider than this, so wider
// stages are rendered frame by frame to numbered PNG files instead.
export const MAX_VIDEO_WIDTH = 4096;

export const sequenceSupported = () =>
  typeof window !== "undefined" && typeof window.showDirectoryPicker === "function";

// Draws every frame at its exact time and writes it into the chosen folder.
// Not tied to playback speed, so no frame is ever dropped. Returns how many
// frames were written.
export async function renderSequence({ stage, canvas, folder, name, frames, fps = 60, onProgress, cancelled }) {
  for (let index = 0; index < frames; index++) {
    if (cancelled()) return index;
    stage.seek(index / fps);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    const file = await folder.getFileHandle(`${name}-${String(index).padStart(5, "0")}.png`, { create: true });
    const writable = await file.createWritable();
    await writable.write(blob);
    await writable.close();
    onProgress(index + 1);
  }
  return frames;
}