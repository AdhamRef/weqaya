import type {
  Answers,
  Audience,
  BlockCategory,
  Device,
  DeviceLanguage,
  Priority,
  RouterType,
  TechLevel,
  WindowsVersion,
} from "./types";
import {
  AUDIENCE_LABELS,
  BLOCK_LABELS,
  DEVICE_LABELS,
  DEVICE_LANGUAGE_LABELS,
  NO_LANGUAGE_DEVICES,
  PRIORITY_LABELS,
  ROUTER_TYPE_LABELS,
  TECH_LABELS,
  WINDOWS_VERSION_LABELS,
} from "./types";
import { isNextDnsId, needsNextDns, normalizeApps } from "./nextdns";
import { cleanDomain } from "./nextdns-settings";

/*
  Answers <-> URL. Encoding the answers into the result URL keeps the
  recommendation shareable, refreshable, and fully functional even before a
  database is provisioned. Persistence (MongoDB) is layered on top as a
  best-effort side effect, never a dependency of the core journey.

  The payload uses only ASCII enum tokens, so btoa/atob (available in both
  the Node server runtime and the browser) is safe here.
*/

const AUDIENCE_VALUES = Object.keys(AUDIENCE_LABELS) as Audience[];
const BLOCK_VALUES = Object.keys(BLOCK_LABELS) as BlockCategory[];
const PRIORITY_VALUES = Object.keys(PRIORITY_LABELS) as Priority[];
const TECH_VALUES = Object.keys(TECH_LABELS) as TechLevel[];
const DEVICE_VALUES = Object.keys(DEVICE_LABELS) as Device[];
const DEVICE_LANGUAGE_VALUES = Object.keys(
  DEVICE_LANGUAGE_LABELS,
) as DeviceLanguage[];
const WINDOWS_VERSION_VALUES = Object.keys(
  WINDOWS_VERSION_LABELS,
) as WindowsVersion[];
const ROUTER_TYPE_VALUES = Object.keys(ROUTER_TYPE_LABELS) as RouterType[];

function toBase64Url(input: string): string {
  return btoa(input).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(input: string): string {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/");
  return atob(padded);
}

/** Serialize answers into a compact, URL-safe token. */
export function encodeAnswers(answers: Answers): string {
  return toBase64Url(JSON.stringify(answers));
}

function isStringArray(v: unknown): v is string[] {
  return Array.isArray(v) && v.every((x) => typeof x === "string");
}

/** Sanitize an untrusted custom denylist into clean, de-duplicated domains. */
function normalizeDomainList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out = new Set<string>();
  for (const x of raw) {
    if (typeof x !== "string") continue;
    const d = cleanDomain(x);
    if (d) out.add(d);
    if (out.size >= 200) break;
  }
  return [...out];
}

/**
 * Validate an arbitrary object into a well-formed `Answers`, or null.
 * Shared by URL decoding and by the server action (both handle untrusted
 * input), so validation lives in exactly one place.
 */
export function validateAnswers(raw: unknown): Answers | null {
  if (!raw || typeof raw !== "object") return null;
  {
    const r = raw as Record<string, unknown>;
    const audience = r.audience;
    const priority = r.priority;
    const tech = r.tech;
    const block = r.block;
    const devices = r.devices;

    if (
      typeof audience !== "string" ||
      !AUDIENCE_VALUES.includes(audience as Audience) ||
      typeof priority !== "string" ||
      !PRIORITY_VALUES.includes(priority as Priority) ||
      typeof tech !== "string" ||
      !TECH_VALUES.includes(tech as TechLevel) ||
      !isStringArray(block) ||
      !isStringArray(devices)
    ) {
      return null;
    }

    const validBlock = block.filter((b): b is BlockCategory =>
      BLOCK_VALUES.includes(b as BlockCategory),
    );
    const validDevices = devices.filter((d): d is Device =>
      DEVICE_VALUES.includes(d as Device),
    );

    if (validBlock.length === 0 || validDevices.length === 0) return null;

    return {
      audience: audience as Audience,
      priority: priority as Priority,
      tech: tech as TechLevel,
      block: validBlock,
      devices: validDevices,
      ...(() => {
        const languages = normalizeDeviceLanguages(
          r.deviceLanguages,
          validDevices,
        );
        return languages ? { deviceLanguages: languages } : {};
      })(),
      ...(validDevices.includes("windows") &&
      typeof r.windowsVersion === "string" &&
      WINDOWS_VERSION_VALUES.includes(r.windowsVersion as WindowsVersion)
        ? { windowsVersion: r.windowsVersion as WindowsVersion }
        : {}),
      ...(validDevices.includes("router") &&
      typeof r.routerType === "string" &&
      ROUTER_TYPE_VALUES.includes(r.routerType as RouterType)
        ? { routerType: r.routerType as RouterType }
        : {}),
      ...(() => {
        const n = r.beneficiaryCount;
        return typeof n === "number" && Number.isFinite(n) && n >= 1
          ? { beneficiaryCount: Math.min(999, Math.floor(n)) }
          : {};
      })(),
      // NextDNS customization — only meaningful when the block choices call for it.
      ...(needsNextDns(validBlock)
        ? {
            ...(() => {
              const apps = normalizeApps(r.apps);
              return apps.length > 0 ? { apps } : {};
            })(),
            ...(r.safeSearch === true ? { safeSearch: true } : {}),
            ...(r.blockBypass === true ? { blockBypass: true } : {}),
            ...(() => {
              const denylist = normalizeDomainList(r.denylist);
              return denylist.length > 0 ? { denylist } : {};
            })(),
            ...(isNextDnsId(r.nextDnsId)
              ? { nextDnsId: r.nextDnsId }
              : {}),
          }
        : {}),
    };
  }
}

/**
 * Keep only language entries for devices that were actually selected and are
 * eligible for a language question (the router is skipped). Returns null when
 * nothing valid remains, so the field is simply omitted rather than stored empty.
 */
function normalizeDeviceLanguages(
  raw: unknown,
  selectedDevices: Device[],
): Partial<Record<Device, DeviceLanguage>> | null {
  if (!raw || typeof raw !== "object") return null;
  const source = raw as Record<string, unknown>;
  const eligible = new Set(
    selectedDevices.filter((d) => !NO_LANGUAGE_DEVICES.includes(d)),
  );

  const result: Partial<Record<Device, DeviceLanguage>> = {};
  for (const device of eligible) {
    const value = source[device];
    if (
      typeof value === "string" &&
      DEVICE_LANGUAGE_VALUES.includes(value as DeviceLanguage)
    ) {
      result[device] = value as DeviceLanguage;
    }
  }

  return Object.keys(result).length > 0 ? result : null;
}

/**
 * Parse and validate an encoded answers token.
 * Returns null for anything malformed — the result page treats null as
 * "start the assessment first", so a tampered URL can never crash the app.
 */
export function decodeAnswers(token: string | undefined | null): Answers | null {
  if (!token) return null;
  try {
    const raw = JSON.parse(fromBase64Url(token)) as Record<string, unknown>;
    return validateAnswers(raw);
  } catch {
    return null;
  }
}
