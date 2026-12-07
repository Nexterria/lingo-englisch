"use client";

import { useEffect, useState } from "react";

import { Volume2 } from "lucide-react";

import { t } from "@/lib/i18n";
import {
  englishVoices,
  getSavedVoice,
  saveVoice,
  speakEnglish,
} from "@/lib/speech";

const SAMPLE = "Hello! Nice to meet you. Let's learn English together.";

type VoiceOption = { uri: string; label: string };

export const VoicePicker = () => {
  const [voices, setVoices] = useState<VoiceOption[] | null>(null);
  const [selected, setSelected] = useState("");

  useEffect(() => {
    if (!("speechSynthesis" in window)) {
      queueMicrotask(() => setVoices([]));
      return;
    }
    const load = () => {
      setVoices(
        englishVoices().map((v) => ({
          uri: v.voiceURI,
          label: `${v.name} (${v.lang})`,
        }))
      );
      setSelected(getSavedVoice() ?? "");
    };
    window.speechSynthesis.addEventListener("voiceschanged", load);
    const timer = setTimeout(load, 300);
    return () => {
      clearTimeout(timer);
      window.speechSynthesis.removeEventListener("voiceschanged", load);
    };
  }, []);

  const choose = (uri: string) => {
    setSelected(uri);
    saveVoice(uri || null);
    speakEnglish(SAMPLE, 0.9, null, uri || undefined);
  };

  return (
    <div className="mt-4 rounded-xl border-2 p-4">
      <p className="font-bold">{t.settings.voice}</p>
      <p className="mb-3 text-sm text-muted-foreground">
        {t.settings.voiceDescription}
      </p>

      {voices && voices.length === 0 ? (
        <p className="text-sm">{t.settings.voiceNone}</p>
      ) : (
        <div className="flex flex-col gap-2 sm:flex-row">
          <select
            value={selected}
            onChange={(e) => choose(e.target.value)}
            dir="ltr"
            className="min-w-0 flex-1 rounded-xl border-2 bg-transparent px-3 py-2"
            aria-label={t.settings.voice}
          >
            <option value="">{t.settings.voiceAuto}</option>
            {voices?.map((v) => (
              <option key={v.uri} value={v.uri}>
                {v.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() =>
              speakEnglish(SAMPLE, 0.9, null, selected || undefined)
            }
            className="inline-flex items-center justify-center gap-2 rounded-xl border-2 px-4 py-2 font-semibold hover:bg-slate-50 dark:hover:bg-accent"
          >
            <Volume2 className="h-5 w-5" />
            {t.settings.voiceTest}
          </button>
        </div>
      )}

      <p className="mt-3 text-xs text-muted-foreground">
        {t.settings.voiceTip}
      </p>
    </div>
  );
};
