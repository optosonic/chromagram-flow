const CANDIDATES = [
  "video/mp4;codecs=avc1.640033",
  "video/mp4",
  "video/webm;codecs=vp9",
  "video/webm;codecs=vp8",
  "video/webm",
];

function pickMimeType() {
  if (typeof MediaRecorder === "undefined") return null;
  return CANDIDATES.find((type) => MediaRecorder.isTypeSupported(type)) || "";
}

export function recordingSupported() {
  return (
    typeof MediaRecorder !== "undefined" &&
    typeof HTMLCanvasElement !== "undefined" &&
    typeof HTMLCanvasElement.prototype.captureStream === "function"
  );
}

export function startCanvasRecording(canvas, fps = 60) {
  const mimeType = pickMimeType();
  const stream = canvas.captureStream(fps);
  const options = { videoBitsPerSecond: 32000000 };
  if (mimeType) options.mimeType = mimeType;

  const recorder = new MediaRecorder(stream, options);
  const chunks = [];
  recorder.ondataavailable = (event) => {
    if (event.data && event.data.size > 0) chunks.push(event.data);
  };
  recorder.start(120);

  const finish = () =>
    new Promise((resolve) => {
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        resolve(new Blob(chunks, { type: mimeType || "video/webm" }));
      };
      if (recorder.state === "inactive") {
        stream.getTracks().forEach((track) => track.stop());
        resolve(new Blob(chunks, { type: mimeType || "video/webm" }));
      } else {
        recorder.stop();
      }
    });

  return {
    extension: (mimeType || "video/webm").includes("mp4") ? "mp4" : "webm",
    stop: finish,
  };
}