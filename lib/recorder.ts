/**
 * Records the microphone (MediaRecorder: Chrome, Firefox and Safari on
 * iPhone and iPad). Only works on https or localhost.
 */
export const MAX_SECONDS = 20;

export const canRecord = () =>
  typeof window !== "undefined" &&
  window.isSecureContext &&
  "MediaRecorder" in window &&
  !!navigator.mediaDevices?.getUserMedia;

// Safari offers mp4, the others webm
const TYPES = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"];

/** Starts at once; `stop` ends it. null: microphone not allowed. */
export const startRecording = () => {
  let stop = () => {};
  let stopped = false;
  const result = (async (): Promise<Blob | null> => {
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
    } catch {
      return null;
    }
    return new Promise((resolve) => {
      const mimeType = TYPES.find((type) => MediaRecorder.isTypeSupported(type));
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : {});
      const chunks: Blob[] = [];
      const timer = setTimeout(() => stop(), MAX_SECONDS * 1000);
      recorder.ondataavailable = (event) => chunks.push(event.data);
      recorder.onstop = () => {
        clearTimeout(timer);
        stream.getTracks().forEach((track) => track.stop());
        resolve(new Blob(chunks, { type: recorder.mimeType || chunks[0]?.type }));
      };
      stop = () => {
        if (recorder.state !== "inactive") recorder.stop();
      };
      recorder.start();
      // stopped while the browser was still asking for permission
      if (stopped) stop();
    });
  })();
  return {
    result,
    stop: () => {
      stopped = true;
      stop();
    },
  };
};
