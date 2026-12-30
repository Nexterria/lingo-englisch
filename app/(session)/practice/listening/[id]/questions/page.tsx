import { notFound } from "next/navigation";

import { DialogLines } from "@/components/practice/dialog-player";
import { PracticeSession } from "@/components/practice/session";
import { Card } from "@/components/ui/card";
import { p } from "@/lib/i18n/practice";
import { DIALOGS, questionItems } from "@/lib/practice/content";
import { newSeed } from "@/lib/practice/seed";

const DialogQuestions = async ({
  params,
}: {
  params: Promise<{ id: string }>;
}) => {
  const { id } = await params;
  const dialog = DIALOGS.find((d) => d.id === id);
  if (!dialog) notFound();
  return (
    <PracticeSession
      items={questionItems(dialog, { skill: "listening", kind: "dialog" }, newSeed())}
      title={dialog.title}
      backHref="/practice/listening"
    >
      <Card>
        <h2 className="mb-3 font-extrabold">{p.listening.showText}</h2>
        <DialogLines lines={dialog.lines} />
      </Card>
    </PracticeSession>
  );
};

export default DialogQuestions;
