import { Page } from "@/components/ui/page-header";
import { SOURCES } from "@/lib/sources";
import { t } from "@/lib/i18n";

const SourcesPage = () => {
  return (
    <Page>
        <h1 className="text-2xl font-extrabold sm:text-3xl">
          {t.sources.title}
        </h1>
        <p className="mb-6 text-muted-foreground">{t.sources.subtitle}</p>

        <ul className="space-y-3" dir="ltr">
          {SOURCES.map((s) => (
            <li key={s.name} className="rounded-2xl border border-border bg-card p-4">
              <a
                href={s.url}
                target="_blank"
                rel="noreferrer noopener"
                className="text-lg font-bold text-brand-600 hover:underline"
              >
                {s.name}
              </a>
              <p className="text-foreground">
                <span className="font-semibold">{t.sources.content}:</span>{" "}
                {s.content}
              </p>
              <p className="text-foreground">
                <span className="font-semibold">{t.sources.license}:</span>{" "}
                <a
                  href={s.licenseUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="underline"
                >
                  {s.license}
                </a>
              </p>
              {s.note && (
                <p className="text-sm text-muted-foreground">{s.note}</p>
              )}
            </li>
          ))}
        </ul>
      </Page>
  );
};

export default SourcesPage;
