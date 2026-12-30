import { notFound } from "next/navigation";

import { PracticeSession } from "@/components/practice/session";
import { questionItems, READING } from "@/lib/practice/content";
import { newSeed } from "@/lib/practice/seed";

const ReadingQuestions = async ({
  params,
}: {
  params: Promise<{ id: string }>;
}) => {
  const { id } = await params;
  const text = READING.find((r) => r.id === id);
  if (!text) notFound();
  return (
    <PracticeSession
      items={questionItems(text, { skill: "reading", kind: "reading" }, newSeed())}
      title={text.title}
      backHref="/practice/reading"
    />
  );
};

export default ReadingQuestions;
