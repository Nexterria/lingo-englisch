/**
 * Speech recognition of the browser (Web Speech API). Chrome, Edge and
 * Safari have it, and only on https or localhost.
 * https://developer.mozilla.org/docs/Web/API/SpeechRecognition
 */
type Recognition = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  abort: () => void;
  onresult:
    | ((event: {
        results: ArrayLike<ArrayLike<{ transcript: string }>>;
      }) => void)
    | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
};

const recogniser = () => {
  if (typeof window === "undefined" || !window.isSecureContext) return null;
  const w = window as unknown as Record<string, (new () => Recognition) | undefined>;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};

export type SpeechSupport = "recognise" | "record" | "insecure" | "none";

export const speechSupport = (): SpeechSupport => {
  if (typeof window === "undefined") return "none";
  if (!window.isSecureContext) return "insecure";
  if (recogniser()) return "recognise";
  return "MediaRecorder" in window && navigator.mediaDevices
    ? "record"
    : "none";
};

/** Listens once. Resolves with up to 3 versions of what was understood. */
export const recognise = () => {
  const Recogniser = recogniser();
  let stop = () => {};
  const result = new Promise<{ heard: string[]; blocked?: boolean }>(
    (resolve) => {
      if (!Recogniser) return resolve({ heard: [], blocked: true });
      const r = new Recogniser();
      r.lang = "en-US";
      r.interimResults = false;
      r.maxAlternatives = 3;
      r.onresult = (event) =>
        resolve({
          heard: Array.from(event.results[0] ?? []).map((x) => x.transcript),
        });
      r.onerror = (event) =>
        resolve({
          heard: [],
          blocked: /not-allowed|service-not-allowed|audio-capture/.test(
            event.error
          ),
        });
      r.onend = () => resolve({ heard: [] });
      stop = () => r.abort();
      try {
        r.start();
      } catch {
        resolve({ heard: [] });
      }
    }
  );
  return { result, stop: () => stop() };
};
