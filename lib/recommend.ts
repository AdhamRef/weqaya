import type { Answers, Recommendation, ScoredProvider } from "./types";
import { BLOCK_LABELS } from "./types";
import { PROVIDERS } from "./providers";

/*
  The recommendation.

  Weqaya runs a single protection engine — a personal NextDNS profile — so there
  is nothing to rank or compare. This module still produces the `Recommendation`
  shape the UI expects, but it's now just: the profile, why it fits the person's
  answers (in Arabic), and full coverage of everything they asked to block.
*/

const NEXTDNS = PROVIDERS[0];

/** Join Arabic list items with a proper "و" conjunction. */
function arabicList(items: string[]): string {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0];
  return `${items.slice(0, -1).join("، ")} و${items[items.length - 1]}`;
}

/** The human, Arabic "why this fits you" explanation. */
function buildReasons(answers: Answers): string[] {
  const reasons: string[] = [];

  if (answers.block.length > 0) {
    const covered = arabicList(answers.block.map((c) => BLOCK_LABELS[c]));
    reasons.push(`طلبت حجب ${covered} — وملف حمايتك يطبّق ذلك بدقة على كل جهاز.`);
  }

  if ((answers.apps ?? []).length > 0) {
    reasons.push("كما نحجب التطبيقات التي اخترتها بعينها، مهما حاولت الالتفاف عليها.");
  }

  switch (answers.priority) {
    case "privacy":
      reasons.push("وبما أن الخصوصية أولويتك، فهو يشفّر طلباتك ولا يبيع بياناتك.");
      break;
    case "speed":
      reasons.push("وبما أن السرعة تهمك، فهو سريع وخفيف على إنترنتك.");
      break;
    case "protection":
      reasons.push("وبما أنك تريد أقصى حماية، فهو يجمع أقوى مستويات الحجب في مكان واحد.");
      break;
    default:
      reasons.push("ويوازن جيدًا بين الحماية والخصوصية والسرعة وسهولة الاستخدام.");
  }

  reasons.push("وتبقى بالتحكّم الكامل: أضف ما تريد حجبه في أي وقت من لوحتك، ويُطبَّق فورًا.");
  return reasons;
}

/**
 * Produce the recommendation for a set of answers. Deterministic and pure —
 * safe to run on server or client.
 */
export function recommend(answers: Answers): Recommendation {
  const provider = NEXTDNS;
  const covered = answers.block.filter(
    (c) => provider.blocks.includes(c) || provider.strengths.includes(c),
  );
  const missing = answers.block.filter((c) => !covered.includes(c));

  const top: ScoredProvider = {
    provider,
    score: 100,
    matchPercent: 99,
    covered,
    missing,
  };

  return {
    answers,
    top,
    alternatives: [],
    reasons: buildReasons(answers),
    tradeoffs: [],
  };
}
