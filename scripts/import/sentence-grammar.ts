/**
 * From which level on may the learner see this sentence? Looks for the
 * grammar topics of content/grammar.csv (past simple: A2, present perfect:
 * B1, passive: B2 …). Simple rules, on purpose a bit too strict: a sentence
 * that is wrongly taken for a harder one is only left out.
 */
import { FUNCTION_WORDS } from "./function-words";
import { irregularForms } from "./grammar";

const { pasts, participles } = irregularForms();

const BE = /^(am|is|are|be|been|was|were)$/;
const BETWEEN =
  /^(not|never|ever|always|already|just|also|really|very|so|too|i|you|he|she|it|we|they)$/;
const DETERMINER = /^(a|an|the|my|your|his|her|our|their|this|that|no|some)$/;

const tokensOf = (sentence: string) =>
  sentence
    .toLowerCase()
    .replaceAll("’", "'")
    .replace(/\bcan't\b/g, "can not")
    .replace(/\bwon't\b/g, "will not")
    .replace(/n't\b/g, " not")
    .replace(/'re\b/g, " are")
    .replace(/'m\b/g, " am")
    .replace(/'ve\b/g, " have")
    .replace(/'ll\b/g, " will")
    .replace(/\b(it|he|she|that|there|what|where|who|how)'s\b/g, "$1 is")
    .match(/[a-z']+/g) ?? [];

/**
 * @param headwords words with an entry of their own: "interesting" and
 *   "morning" are no verb forms
 */
export const grammarLevel = (
  sentence: string,
  headwords: Set<string>
): "A1" | "A2" | "B1" | "B2" | "C1" => {
  const words = tokensOf(sentence);
  const own = (w: string) => headwords.has(w) || !!FUNCTION_WORDS[w];
  let level = 0;
  const atLeast = (n: number) => {
    level = Math.max(level, n);
  };
  const question = sentence.trim().endsWith("?");

  words.forEach((w, i) => {
    const previous = words[i - 1] ?? "";
    // the verb before this word, skipping "not", "you", "already" …
    let k = i - 1;
    while (k >= 0 && BETWEEN.test(words[k])) k--;
    const helper = words[k] ?? "";
    const ed = /[a-z]{2}ed$/.test(w) && !own(w);
    const ing = /[a-z]{2}ing$/.test(w) && !own(w);
    const participle = ed || (participles.has(w) && !DETERMINER.test(previous));

    if (/^(will|did|was|were|could|shall|than)$/.test(w)) atLeast(1);
    if (w === "most" && previous === "the") atLeast(1);
    if (ing && BE.test(helper))
      atLeast(/^(was|were|been)$/.test(helper) ? 2 : 1);
    if (ed && !BE.test(helper)) atLeast(1);
    if (pasts.has(w) && !DETERMINER.test(previous)) atLeast(1);
    if (
      /^(if|because|while|although|though|unless|until|might|must|should|whose)$/.test(
        w
      )
    )
      atLeast(2);
    if (/^(when|who|which)$/.test(w) && !(question && i <= 1)) atLeast(2);
    if (participle && /^(have|has)$/.test(helper)) atLeast(2);
    if (participle && helper === "had") atLeast(3);
    if (participle && BE.test(helper) && !own(w)) atLeast(3);
    if (
      w === "would" &&
      !/^(like|love)$/.test(words[i + 1] ?? "") &&
      !(
        BETWEEN.test(words[i + 1] ?? "") &&
        /^(like|love)$/.test(words[i + 2] ?? "")
      )
    )
      atLeast(3);
  });
  // "Never have I …", "It was … who": inversion after never / rarely
  if (
    /^(never|rarely|seldom|hardly) (have|has|had|do|does|did)\b/i.test(sentence)
  )
    atLeast(4);
  return (["A1", "A2", "B1", "B2", "C1"] as const)[level];
};
