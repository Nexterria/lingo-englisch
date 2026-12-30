import { NeedLesson } from "@/components/practice/need-lesson";
import { PracticeSession } from "@/components/practice/session";
import { getKnownSentences } from "@/db/practice";
import { p } from "@/lib/i18n/practice";

const DictationPage = async () => {
  const sentences = (await getKnownSentences()).slice(0, 6);
  if (sentences.length === 0) return <NeedLesson />;
  return (
    <PracticeSession
      items={sentences.map((s) => ({
        id: s.id,
        type: "dictation",
        text: s.en,
        hint: s.fa,
        meta: { skill: "listening", kind: "dictation", ref: s.en, active: true },
      }))}
      title={p.listening.dictation}
      backHref="/practice/listening"
    />
  );
};

export default DictationPage;
