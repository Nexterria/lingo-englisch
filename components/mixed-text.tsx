import { Fragment, type ReactNode } from "react";

import { locale } from "@/lib/i18n";

/**
 * Renders text that mixes Persian (right-to-left) and Latin script
 * (English/German, left-to-right). Every run in the "other" direction is
 * isolated, so punctuation and blanks ("I ___ a student.") stay in place.
 */
const LATIN_RUN =
  /((?:[0-9]+\. )?[/A-Za-zÄÖÜäöüßæðθŋɐ-ʯˈˌː][A-Za-zÄÖÜäöüßæðθŋɐ-ʯˈˌː0-9'’_\-–\s/.,:!?]*[A-Za-zÄÖÜäöüßæðθŋɐ-ʯː0-9_.!?/]|[A-Za-z])/g;
const PERSIAN_RUN = /([؀-ۿ‌][؀-ۿ‌\s،؛؟!.:«»()۰-۹0-9\-]*[؀-ۿ‌؟!.»)]|[؀-ۿ])/g;

type MixedTextProps = {
  text: string;
  /** Direction of the surrounding text. Default: the UI direction. */
  base?: "ltr" | "rtl";
  /** Optional renderer for each run, e.g. to add word hints. */
  render?: (part: string) => ReactNode;
};

export const MixedText = ({
  text,
  base = locale.dir,
  render = (part) => part,
}: MixedTextProps) => {
  const rtlPage = base === "rtl";
  const parts = text.split(rtlPage ? LATIN_RUN : PERSIAN_RUN);

  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <bdi
            key={i}
            className={part.length <= 24 ? "whitespace-nowrap" : undefined}
            dir={rtlPage ? "ltr" : "rtl"}
            lang={rtlPage ? "en" : "fa"}
          >
            {render(part)}
          </bdi>
        ) : (
          <Fragment key={i}>{render(part)}</Fragment>
        )
      )}
    </>
  );
};
