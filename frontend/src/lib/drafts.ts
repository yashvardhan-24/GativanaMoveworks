"use client";

// Safe opt-in browser draft helper.
// Stores ONLY minimal non-sensitive route/move fields, expires after 14 days,
// and never stores phone numbers, emails, or uploaded photo files by default.

const DRAFT_KEY = "gativana:enquiry-draft:v1";
const CHECKLIST_KEY = "gativana:checklist:v1";
const DRAFT_TTL_MS = 14 * 24 * 60 * 60 * 1000;

export interface SafeEnquiryDraft {
  serviceSlug: string;
  size: string;
  originText: string;
  destinationText: string;
  moveDate: string;
  savedAt: string;
  expiresAt: string;
}

export function loadDraft(): SafeEnquiryDraft | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SafeEnquiryDraft;
    if (!parsed.expiresAt || Date.parse(parsed.expiresAt) < Date.now()) {
      localStorage.removeItem(DRAFT_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveDraft(input: {
  serviceSlug: string;
  size: string;
  originText: string;
  destinationText: string;
  moveDate: string;
}): SafeEnquiryDraft | null {
  const now = Date.now();
  const payload: SafeEnquiryDraft = {
    serviceSlug: input.serviceSlug,
    size: input.size,
    originText: input.originText,
    destinationText: input.destinationText,
    moveDate: input.moveDate,
    savedAt: new Date(now).toISOString(),
    expiresAt: new Date(now + DRAFT_TTL_MS).toISOString(),
  };
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(payload));
    return payload;
  } catch {
    return null;
  }
}

export function clearDraft(): void {
  try {
    localStorage.removeItem(DRAFT_KEY);
  } catch {
    // Ignore storage access errors in restricted browsing modes
  }
}

export function loadChecklist(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(CHECKLIST_KEY);
    return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

export function saveChecklist(state: Record<string, boolean>): void {
  try {
    localStorage.setItem(CHECKLIST_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage access errors
  }
}
