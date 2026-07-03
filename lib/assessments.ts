import type { Answers } from "./types";
import type { SessionUser } from "./auth";
import { getDb } from "./prisma";
import { recommend } from "./recommend";
import { encodeAnswers } from "./answers";
import { needsNextDns, normalizeApps } from "./nextdns";
import { createProfile } from "./nextdns-api";

/**
 * Turn a finished assessment into a saved, account-linked record.
 *
 * SERVER ONLY — called from the sign-up / login actions and the finalize action
 * once we know *who* the person is. This is where a personal NextDNS profile is
 * created (named after the user) and where the whole assessment — answers,
 * chosen apps, the profile id, the recommendation — is persisted against the
 * account. Best-effort throughout: a missing API key or database degrades
 * gracefully and never blocks the person from reaching their result.
 */

export interface FinalizeResult {
  /** Answers token, enriched with the NextDNS profile id when one was created. */
  token: string;
  /** The saved assessment row id, when a database is configured. */
  assessmentId?: string;
  nextDnsId?: string;
}

export async function provisionAndLink(
  answers: Answers,
  user: SessionUser,
  profileName?: string,
): Promise<FinalizeResult> {
  // The label for this profile: the name the person chose for it, or their own
  // name for their first one. Used to name the NextDNS profile *and* to tell a
  // person's multiple profiles apart in the dashboard.
  const label = (profileName ?? "").trim().slice(0, 60) || user.name;

  // 1) Provision a personal NextDNS profile when the block choices call for it
  //    and there's a device — other than the router — to run it on. Best-effort:
  //    no API key ⇒ null ⇒ fall back to a public resolver.
  let nextDnsId: string | undefined;
  if (
    needsNextDns(answers.block) &&
    answers.devices.some((d) => d !== "router")
  ) {
    try {
      const id = await createProfile({
        block: answers.block,
        apps: normalizeApps(answers.apps),
        safeSearch: answers.safeSearch === true,
        blockBypass: answers.blockBypass === true,
        name: label,
      });
      if (id) nextDnsId = id;
    } catch {
      /* keep going with the fallback resolver */
    }
  }

  const enriched: Answers = nextDnsId ? { ...answers, nextDnsId } : answers;
  const token = encodeAnswers(enriched);

  // 2) Persist the assessment against the account.
  const db = getDb();
  if (!db) return { token, nextDnsId };
  try {
    const rec = recommend(enriched);
    const row = await db.assessment.create({
      data: {
        audience: enriched.audience,
        block: enriched.block,
        priority: enriched.priority,
        tech: enriched.tech,
        devices: enriched.devices,
        deviceLanguages: enriched.deviceLanguages ?? {},
        windowsVersion: enriched.windowsVersion ?? null,
        apps: enriched.apps ?? [],
        safeSearch: enriched.safeSearch ?? null,
        blockBypass: enriched.blockBypass ?? null,
        nextDnsId: nextDnsId ?? null,
        // Label profiles that have their own NextDNS config; plain public-resolver
        // assessments stay unlabelled and fall back to a default in the dashboard.
        profileName: nextDnsId ? label : null,
        recommendedId: rec.top.provider.id,
        matchPercent: rec.top.matchPercent,
        userId: user.id,
      },
    });
    return { token, assessmentId: row.id, nextDnsId };
  } catch {
    return { token, nextDnsId };
  }
}
