import type { Assessment } from "@prisma/client";
import type { Answers } from "./types";
import type { SessionUser } from "./auth";
import { getDb } from "./prisma";
import { recommend } from "./recommend";
import { encodeAnswers } from "./answers";
import { needsNextDns, normalizeApps } from "./nextdns";
import { createProfile, isNextDnsConfigured, quizCategoryIds } from "./nextdns-api";
import { loadProfileSettings, saveProfileSettings } from "./nextdns-profile";
import { logEvents } from "./journey-log";
import { beneficiaryKindFor, type BeneficiaryInput } from "./beneficiary";

export interface BeneficiaryWithProfiles {
  id: string;
  name: string;
  phone: string;
  kind: string;
  createdAt: Date;
  profiles: {
    id: string;
    profileName: string | null;
    nextDnsId: string | null;
    activated: boolean;
  }[];
}

/** A user's beneficiaries, each with the profiles created for them (dashboard). */
export async function listBeneficiariesWithProfiles(
  userId: string,
): Promise<BeneficiaryWithProfiles[]> {
  const db = getDb();
  if (!db) return [];
  try {
    const rows = await db.beneficiary.findMany({
      where: { ownerId: userId },
      orderBy: { createdAt: "desc" },
      include: {
        assessments: {
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            profileName: true,
            nextDnsId: true,
            activated: true,
          },
        },
      },
    });
    return rows.map((b) => ({
      id: b.id,
      name: b.fullName,
      phone: b.phone,
      kind: b.kind,
      createdAt: b.createdAt,
      profiles: b.assessments,
    }));
  } catch {
    return [];
  }
}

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
  /**
   * True when a personal NextDNS profile was *required* (the block choices call
   * for one, on a non-router device) and NextDNS *is* configured, yet the API
   * failed to create it. The caller must NOT send the person to activation in
   * this case — protection wouldn't actually be enforced — and should show a
   * "something went wrong, try again later" error instead. Nothing is persisted.
   */
  profileError?: boolean;
}

/** The account's protection: the newest, for the few made before there was only one. */
async function currentProtection(userId: string): Promise<Assessment | null> {
  // Not swallowed: failing to read it must not make a second one.
  return (await getDb()?.assessment.findFirst({ where: { userId, nextDnsId: { not: null } }, orderBy: { createdAt: "desc" } })) ?? null;
}

/** New answers on a protection that exists. They only add blocks: taking one off has its own wait. */
async function strengthen(current: Assessment, answers: Answers): Promise<FinalizeResult> {
  const nextDnsId = current.nextDnsId!;
  const union = <T,>(a: T[], b: T[] = []) => [...new Set([...a, ...b])];
  const loaded = await loadProfileSettings(nextDnsId);
  const s = loaded.settings;
  const saved =
    s &&
    (await saveProfileSettings(nextDnsId, {
      ...s,
      categories: union(s.categories, quizCategoryIds(answers.block)),
      services: union(s.services, normalizeApps(answers.apps)),
      safeSearch: s.safeSearch || answers.safeSearch === true,
      blockBypass: s.blockBypass || answers.blockBypass === true,
      denylist: union(s.denylist, answers.denylist),
    }));
  if (!saved?.ok && isNextDnsConfigured()) return { token: encodeAnswers(answers), profileError: true };

  await getDb()!.assessment.update({
    where: { id: current.id },
    data: {
      block: union(current.block, answers.block),
      apps: union(current.apps, answers.apps),
      devices: union(current.devices, answers.devices),
      deviceLanguages: { ...((current.deviceLanguages as Record<string, string> | null) ?? {}), ...answers.deviceLanguages },
      windowsVersion: answers.windowsVersion ?? current.windowsVersion,
      routerType: answers.routerType ?? current.routerType,
    },
  });
  // The steps that follow are for the devices they just chose.
  return { token: encodeAnswers({ ...answers, nextDnsId }), assessmentId: current.id, nextDnsId };
}

export async function provisionAndLink(
  answers: Answers,
  user: SessionUser,
  profileName?: string,
  beneficiary?: BeneficiaryInput,
): Promise<FinalizeResult> {
  // The label for this profile: the explicit name, else the beneficiary's name
  // (when protecting someone else), else the owner's own name for their first
  // one. Used to name the NextDNS profile *and* to tell profiles apart.
  const label =
    (profileName ?? "").trim().slice(0, 60) ||
    (beneficiary ? beneficiary.name.slice(0, 60) : "") ||
    user.name;

  // One protection for each account: answering again adds to the one they have.
  const current = await currentProtection(user.id);
  if (current?.nextDnsId) return strengthen(current, answers);

  // 1) Provision a personal NextDNS profile when the block choices call for it
  //    and there's a device — other than the router — to run it on. Best-effort:
  //    no API key ⇒ null ⇒ fall back to a public resolver.
  let nextDnsId: string | undefined;
  const mustProvision =
    needsNextDns(answers.block) && answers.devices.some((d) => d !== "router");
  if (mustProvision) {
    try {
      const id = await createProfile({
        block: answers.block,
        apps: normalizeApps(answers.apps),
        safeSearch: answers.safeSearch === true,
        blockBypass: answers.blockBypass === true,
        denylist: answers.denylist,
        // NextDNS name: "<owner> - <beneficiary?> - <profile label?> - Weqaya".
        ownerName: user.name,
        beneficiaryName: beneficiary?.name,
        profileLabel: (profileName ?? "").trim() || undefined,
      });
      if (id) nextDnsId = id;
    } catch {
      /* falls through to the hard-failure check below */
    }

    // A profile was REQUIRED but couldn't be created while a key IS configured:
    // that's a real NextDNS outage, not the dev "no key" fallback. Abort with a
    // clear error rather than silently sending the person to setup on a resolver
    // that won't enforce their choices. Persist nothing, so a retry is clean.
    if (!nextDnsId && isNextDnsConfigured()) {
      const db = getDb();
      if (db) await logEvents(db, user.id, [{ kind: "provisionFailed", detail: "" }]);
      return { token: encodeAnswers(answers), profileError: true };
    }
  }

  const enriched: Answers = nextDnsId ? { ...answers, nextDnsId } : answers;
  const token = encodeAnswers(enriched);

  // 2) Persist the assessment against the account.
  const db = getDb();
  if (!db) return { token, nextDnsId };
  try {
    // Find-or-create the beneficiary (a first-class person that can hold several
    // profiles). Best-effort: on failure the assessment still keeps the snapshot.
    let beneficiaryId: string | undefined;
    if (beneficiary) {
      try {
        const existing = await db.beneficiary.findFirst({
          where: {
            ownerId: user.id,
            fullName: beneficiary.name,
            phone: beneficiary.phone,
          },
          select: { id: true },
        });
        beneficiaryId =
          existing?.id ??
          (
            await db.beneficiary.create({
              data: {
                fullName: beneficiary.name,
                phone: beneficiary.phone,
                kind: beneficiaryKindFor(enriched.audience) ?? "person",
                ownerId: user.id,
              },
              select: { id: true },
            })
          ).id;
      } catch {
        /* non-fatal — the snapshot fields below still record who it's for */
      }
    }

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
        routerType: enriched.routerType ?? null,
        beneficiaryCount: enriched.beneficiaryCount ?? null,
        apps: enriched.apps ?? [],
        safeSearch: enriched.safeSearch ?? null,
        blockBypass: enriched.blockBypass ?? null,
        nextDnsId: nextDnsId ?? null,
        // Label profiles that have their own NextDNS config; plain public-resolver
        // assessments stay unlabelled and fall back to a default in the dashboard.
        profileName: nextDnsId ? label : null,
        beneficiaryName: beneficiary?.name ?? null,
        beneficiaryPhone: beneficiary?.phone ?? null,
        beneficiaryId: beneficiaryId ?? null,
        recommendedId: rec.top.provider.id,
        matchPercent: rec.top.matchPercent,
        userId: user.id,
      },
    });

    // What this person locked for good holds in their new protection too. Reading it
    // switches on what's missing; if that fails now, the next read does it.
    if (nextDnsId) await loadProfileSettings(nextDnsId).catch(() => null);

    return { token, assessmentId: row.id, nextDnsId };
  } catch {
    return { token, nextDnsId };
  }
}
