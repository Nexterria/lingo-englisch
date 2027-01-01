"use client";

import { useVoice, VoiceButton, VoiceNote } from "./voice";

/** What this browser can do, before the learner starts. */
export const SpeakingInfo = () => {
  const voice = useVoice();
  return (
    <div className="mt-6 max-w-prose space-y-3">
      {voice.mode === "insecure" && (
        <VoiceButton voice={voice} variant="primary" onStart={() => {}} />
      )}
      <VoiceNote voice={voice} />
    </div>
  );
};
