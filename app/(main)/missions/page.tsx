import Link from "next/link";
import { eq } from "drizzle-orm";

import { Page } from "@/components/ui/page-header";
import db from "@/db/drizzle";
import { missionRuns } from "@/db/schema";
import { configuredProviders } from "@/lib/ai/providers";
import { auth } from "@/lib/auth";
import { locale, t } from "@/lib/i18n";
import { MISSIONS } from "@/lib/missions";

export const metadata = { title: t.missions.title };

const MissionsPage = async () => {
  const { userId } = await auth();
  const runs = await db
    .select({ id: missionRuns.missionId, status: missionRuns.status })
    .from(missionRuns)
    .where(eq(missionRuns.userId, userId ?? ""));
  const won = new Set(runs.filter((r) => r.status === "won").map((r) => r.id));
  const open = new Set(
    runs.filter((r) => r.status === "open").map((r) => r.id)
  );
  const ready = configuredProviders().length > 0;

  return (
    <Page>
        <h1 className="text-2xl font-extrabold">{t.missions.title}</h1>
        <p className="mb-6 text-muted-foreground">{t.missions.subtitle}</p>
        {!ready && (
          <p className="mb-6 rounded-2xl border-2 border-lingo-gold bg-lingo-goldSoft p-4">
            {t.missions.none}{" "}
            <Link href="/chat" className="font-bold underline">
              {t.nav.chat}
            </Link>
          </p>
        )}
        <ul className="grid gap-3 sm:grid-cols-2">
          {MISSIONS.map((m) => (
            <li key={m.id}>
              <Link
                href={`/missions/${m.id}`}
                className="flex h-full items-start gap-4 rounded-2xl border border-border bg-card shadow-card p-4 transition hover:-translate-y-0.5 hover:border-brand-400"
              >
                <span aria-hidden className="text-4xl leading-none">
                  {m.emoji}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-extrabold">{m.title[locale.lang]}</span>
                    <span className="rounded-full bg-muted px-2 text-xs font-bold text-muted-foreground">
                      {m.level}
                    </span>
                  </span>
                  <span className="block text-sm leading-relaxed text-muted-foreground">
                    {m.scene[locale.lang]}
                  </span>
                  {(won.has(m.id) || open.has(m.id)) && (
                    <span className="mt-1 block text-sm font-bold text-brand-700">
                      {open.has(m.id) ? t.missions.open : `✓ ${t.missions.won}`}
                    </span>
                  )}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Page>
  );
};

export default MissionsPage;
