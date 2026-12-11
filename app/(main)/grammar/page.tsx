import Link from "next/link";

import { FeedWrapper } from "@/components/feed-wrapper";
import { GrammarReadMarker } from "@/components/grammar-read-marker";
import { getGrammarTopics } from "@/db/queries";
import { locale, t } from "@/lib/i18n";

const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;

type GrammarPageProps = {
  searchParams: Promise<{ q?: string }>;
};

const GrammarPage = async ({ searchParams }: GrammarPageProps) => {
  const { q = "" } = await searchParams;
  const query = q.trim();
  const topics = await getGrammarTopics(query);

  const grouped = LEVELS.map((level) => ({
    level,
    topics: topics.filter((topic) => topic.level === level),
  })).filter((group) => group.topics.length > 0);
  const grammarTexts = t.grammar ?? {
    title: "گرامر",
    subtitle:
      "موضوع‌ها بر اساس سطح CEFR، همراه با توضیح کوتاه، مثال و خطاهای رایج.",
    search: "جست‌وجوی موضوع …",
    empty: "موضوع گرامری مطابقی پیدا نشد.",
    autoUnverified: "این محتوا خودکار ساخته شده و هنوز بررسی نشده است.",
    read: "خوانده شد",
    markRead: "علامت‌گذاری به‌عنوان خوانده‌شده",
    markUnread: "علامت‌گذاری به‌عنوان خوانده‌نشده",
  };
  const markerLabels = {
    read: grammarTexts.read,
    markRead: grammarTexts.markRead,
    markUnread: grammarTexts.markUnread,
  };

  return (
    <div className="px-6">
      <FeedWrapper>
        <h1 className="text-2xl font-bold text-neutral-800">{grammarTexts.title}</h1>
        <p className="mb-6 text-muted-foreground">{grammarTexts.subtitle}</p>

        <form action="/grammar" className="mb-6">
          <input
            name="q"
            defaultValue={query}
            placeholder={grammarTexts.search}
            className="w-full rounded-xl border-2 border-slate-200 bg-transparent px-4 py-2 outline-none focus:border-brand-400"
          />
        </form>

        {grouped.length === 0 && (
          <p className="text-muted-foreground">{grammarTexts.empty}</p>
        )}

        <div className="space-y-6">
          {grouped.map((group) => (
            <section key={group.level}>
              <h2
                dir="ltr"
                className="mb-3 inline-flex rounded-lg bg-brand-50 px-3 py-1 text-sm font-bold text-brand-700 dark:bg-brand-50/20 dark:text-brand-200"
              >
                {group.level}
              </h2>
              <ul className="grid gap-3 md:grid-cols-2">
                {group.topics.map((topic) => (
                  <li
                    key={topic.slug}
                    className="rounded-2xl border-2 bg-white p-4 dark:bg-card"
                  >
                    <div className="mb-2 flex items-start justify-between gap-2">
                      <Link
                        href={`/grammar/${topic.slug}`}
                        className="text-base font-bold text-brand-700 hover:underline dark:text-brand-200"
                      >
                        {locale.lang === "fa" ? topic.titleFa : topic.titleDe}
                      </Link>
                      <GrammarReadMarker slug={topic.slug} labels={markerLabels} />
                    </div>
                    <p dir="rtl" lang="fa" className="text-sm text-neutral-700">
                      {topic.summaryFa}
                    </p>
                    {topic.validationStatus !== "verified" && (
                      <p className="mt-2 text-xs font-semibold text-amber-700 dark:text-amber-200">
                        {grammarTexts.autoUnverified}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </FeedWrapper>
    </div>
  );
};

export default GrammarPage;
