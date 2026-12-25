/**
 * On-device text screen for the first-phase notes feature.
 * The rules are a hand-curated, repository-local English-language list; no
 * external classifier or third-party rule source is used in this phase. The
 * coverage is intentionally limited:
 * it catches listed terms and common obfuscations, but cannot judge context,
 * new slang, every spelling, or other languages. Unreadable input fails closed.
 */
import { SessionValidationError } from "./session-validation";

const BLOCKED_TERMS = [
  "asshole",
  "bastard",
  "bitch",
  "bullshit",
  "crap",
  "cunt",
  "damn",
  "dickhead",
  "dumbass",
  "fuck",
  "jackass",
  "moron",
  "piss",
  "prick",
  "retard",
  "shit",
  "stupid",
  "whore",
];

/** Normalize common punctuation/spacing tricks before exact token matching. */
function normalizedWords(value: string): string[] {
  return value
    .normalize("NFKC")
    .toLocaleLowerCase("en-US")
    .replace(/[@4]/g, "a")
    .replace(/[!1|]/g, "i")
    .replace(/[$5]/g, "s")
    .replace(/[0]/g, "o")
    .replace(/[^a-z]+/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

/** Reject listed profanity and derogatory terms before a note is stored. */
export function assertTextAllowed(text: string): void {
  try {
    if (typeof text !== "string") {
      throw new SessionValidationError("Note text could not be checked.");
    }
    const words = normalizedWords(text);
    const blocked = new Set(BLOCKED_TERMS);
    if (words.some((word) => blocked.has(word))) {
      throw new SessionValidationError(
        "This note contains language that is not allowed. Edit it before saving."
      );
    }
  } catch (error) {
    if (error instanceof SessionValidationError) throw error;
    throw new SessionValidationError("Note text could not be checked. It was not saved.");
  }
}
