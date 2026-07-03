import type {
  Answers,
  BlockCategory,
  DnsProvider,
  Priority,
  Recommendation,
  ScoredProvider,
  TechLevel,
} from "./types";
import { BLOCK_LABELS, PRIORITY_LABELS } from "./types";
import { PROVIDERS } from "./providers";

/*
  The recommendation engine.

  It does not "output a DNS" — it scores every provider against the person's
  real answers, then explains, in Arabic, *why* the winner fits them, and
  honestly contrasts the alternatives. This is where trust is earned.

  The overriding priority is coverage: the recommended DNS must block what the
  person actually asked to block. Only among providers that cover the same
  amount do the softer dimensions decide the winner:
    • coverage  — does it block what they asked for?   (PRIMARY — decides the rank)
    • priority  — does it excel at what they value most?
    • tech      — does its setup match their comfort level?
    • audience  — is it a good fit for who they're protecting?
*/

/** Points for covering one requested category. Weighted heavily so that blocking
 *  what the user asked for dominates the score (and thus the match percentage). */
function categoryPoints(provider: DnsProvider, cat: BlockCategory): number {
  if (provider.strengths.includes(cat)) return 4;
  if (provider.blocks.includes(cat)) return 3;
  return -6; // asked for it, can't deliver — a heavy cost
}

function coverageScore(provider: DnsProvider, block: BlockCategory[]): number {
  return block.reduce((sum, cat) => sum + categoryPoints(provider, cat), 0);
}

function priorityScore(provider: DnsProvider, priority: Priority): number {
  const r = provider.ratings;
  switch (priority) {
    case "protection":
      return r.protection * 2;
    case "privacy":
      return r.privacy * 2;
    case "speed":
      return r.speed * 2;
    case "balance":
      return ((r.protection + r.privacy + r.speed + r.ease) / 4) * 2;
  }
}

function techScore(provider: DnsProvider, tech: TechLevel): number {
  const { ease } = provider.ratings;
  switch (tech) {
    case "beginner":
      // Simplicity matters most; accounts and tinkering are friction.
      return ease * 1.4 - (provider.requiresAccount ? 4 : 0) - (provider.customizable ? 1 : 0);
    case "intermediate":
      return ease * 0.6 - (provider.requiresAccount ? 1.5 : 0);
    case "advanced":
      // Power users get value from customization.
      return (provider.customizable ? 3 : 0) + ease * 0.2;
  }
}

function audienceScore(provider: DnsProvider, answers: Answers): number {
  return provider.goodFor.includes(answers.audience) ? 2.5 : 0;
}

/** The best score any conceivable provider could earn for these answers. */
function idealScore(answers: Answers): number {
  const techIdeal =
    answers.tech === "beginner" ? 7 : answers.tech === "intermediate" ? 3 : 4;
  return 4 * Math.max(answers.block.length, 1) + 10 + techIdeal + 2.5;
}

function scoreProvider(provider: DnsProvider, answers: Answers): ScoredProvider {
  const score =
    coverageScore(provider, answers.block) +
    priorityScore(provider, answers.priority) +
    techScore(provider, answers.tech) +
    audienceScore(provider, answers);

  const covered = answers.block.filter(
    (cat) => provider.blocks.includes(cat) || provider.strengths.includes(cat),
  );
  const missing = answers.block.filter((cat) => !covered.includes(cat));

  const matchPercent = Math.max(
    35,
    Math.min(99, Math.round((score / idealScore(answers)) * 100)),
  );

  return { provider, score, matchPercent, covered, missing };
}

/** Join Arabic list items with proper "و" conjunction. */
function arabicList(items: string[]): string {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0];
  return `${items.slice(0, -1).join("، ")} و${items[items.length - 1]}`;
}

/** Build the human, Arabic "why this fits you" explanation. */
function buildReasons(top: ScoredProvider, answers: Answers): string[] {
  const reasons: string[] = [];
  const p = top.provider;

  // 1. Coverage — what they asked for and got.
  if (top.covered.length > 0) {
    const covered = arabicList(top.covered.map((c) => BLOCK_LABELS[c]));
    reasons.push(`طلبت حجب ${covered}، و${p.name} يقوم بذلك بفعالية.`);
  }

  // 2. Priority alignment.
  const r = p.ratings;
  if (answers.priority === "speed" && r.speed >= 4) {
    reasons.push("وبما أن السرعة تهمك، فهو من أسرع الخيارات وأقلها تأثيرًا على إنترنتك.");
  } else if (answers.priority === "privacy" && r.privacy >= 4) {
    reasons.push("وبما أن الخصوصية أولويتك، فهو لا يسجّل نشاطك ويشفّر طلباتك.");
  } else if (answers.priority === "protection" && r.protection >= 4) {
    reasons.push("وبما أنك تريد أقصى حماية، فهو يقدّم أحد أقوى مستويات الحجب المتاحة.");
  } else if (answers.priority === "balance") {
    reasons.push(`وقد اخترت التوازن، و${p.name} يوازن جيدًا بين الحماية والخصوصية والسرعة.`);
  } else {
    reasons.push(`ويتوافق مع ما يهمك: ${PRIORITY_LABELS[answers.priority]}.`);
  }

  // 3. Tech-comfort alignment.
  if (answers.tech === "beginner") {
    reasons.push(
      p.requiresAccount
        ? "وسنرشدك خطوة بخطوة عبر إعداده حتى لو كان يحتاج بعض الضبط."
        : "وبما أنك تفضّل البساطة، فإعداده لا يحتاج حسابًا ولا تطبيقات — أرقام تُدخلها مرة واحدة.",
    );
  } else if (answers.tech === "advanced" && p.customizable) {
    reasons.push("وبما أنك مرتاح مع الإعدادات المتقدمة، ستستفيد من تحكمه الدقيق لكل جهاز.");
  }

  // 4. Honest caveat if something requested isn't covered.
  if (top.missing.length > 0) {
    const missing = arabicList(top.missing.map((c) => BLOCK_LABELS[c]));
    reasons.push(`ملاحظة بصدق: لا يحجب ${missing} بشكل منفصل — وسنقترح عليك حلًا مكمّلًا لذلك.`);
  }

  return reasons;
}

/** Short Arabic note contrasting each alternative with the top pick. */
function buildTradeoff(alt: ScoredProvider, top: ScoredProvider): string {
  const a = alt.provider;
  const t = top.provider;

  // More coverage but more friction.
  if (alt.covered.length > top.covered.length) {
    return a.requiresAccount
      ? "يحجب فئات أكثر، لكنه يتطلب إنشاء حساب وبعض الضبط."
      : "يحجب فئات أكثر بتوازن مختلف قليلًا.";
  }
  // Faster.
  if (a.ratings.speed > t.ratings.speed) {
    return "أسرع قليلًا، لكنه يغطّي فئات أقل مما طلبت.";
  }
  // More private.
  if (a.ratings.privacy > t.ratings.privacy) {
    return "خصوصيته أعلى، مع تغطية مختلفة للفئات.";
  }
  // Easier.
  if (a.ratings.ease > t.ratings.ease) {
    return "أبسط في الإعداد، مع حماية جيدة وإن كانت أقل شمولًا.";
  }
  return "بديل قوي بتوازن مختلف قليلًا يناسب بعض الحالات.";
}

/**
 * Rank two scored providers: block-what-they-asked-for first, then overall fit.
 */
function compareScored(a: ScoredProvider, b: ScoredProvider): number {
  // 1) Block what the user asked for — the fewest unmet categories wins.
  if (a.missing.length !== b.missing.length)
    return a.missing.length - b.missing.length;
  // 2) Among equal coverage, the best overall fit wins. `score` already
  //    rewards best-in-class blocking (strength) alongside priority/tech/audience.
  if (b.score !== a.score) return b.score - a.score;
  return b.provider.ratings.protection - a.provider.ratings.protection;
}

/**
 * The best provider for these answers, excluding one by id. Used to pick the
 * router's resolver when the devices run a (rate-limited) NextDNS profile —
 * the router carries the whole home's traffic, so it needs an unlimited public
 * resolver that still matches what the person wants blocked.
 */
export function bestProviderExcluding(
  answers: Answers,
  excludeId: string,
): ScoredProvider {
  return PROVIDERS.filter((p) => p.id !== excludeId)
    .map((p) => scoreProvider(p, answers))
    .sort(compareScored)[0];
}

/**
 * Produce a full recommendation for a set of answers.
 * Deterministic and pure — safe to run on server or client.
 */
export function recommend(answers: Answers): Recommendation {
  const scored = PROVIDERS.map((p) => scoreProvider(p, answers)).sort(
    compareScored,
  );

  const [top, ...rest] = scored;
  const alternatives = rest.slice(0, 2);

  return {
    answers,
    top,
    alternatives,
    reasons: buildReasons(top, answers),
    tradeoffs: alternatives.map((alt) => ({
      providerId: alt.provider.id,
      note: buildTradeoff(alt, top),
    })),
  };
}
