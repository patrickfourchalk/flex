/**
 * Trust-boundary validation shared by local session services and UI entry points.
 * Local-only persistence has no SQL layer; records are validated before storage.
 */
import type {
  SessionMediaKind,
  SessionNote,
  SessionRole,
  SessionUser,
  TrainingSession,
} from "./session-model";

export const MAX_NOTE_LENGTH = 500;
export const MAX_SESSION_IMAGE_BYTES = 25 * 1024 * 1024;
export const MAX_SESSION_VIDEO_BYTES = 100 * 1024 * 1024;

/** A caller-safe validation error suitable for a visible form message. */
export class SessionValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SessionValidationError";
  }
}

/** Require a string identifier with a small, safe character set. */
export function validateIdentifier(value: unknown, label = "Identifier"): string {
  if (
    typeof value !== "string" ||
    value.length < 1 ||
    value.length > 128 ||
    !/^[A-Za-z0-9._@-]+$/.test(value)
  ) {
    throw new SessionValidationError(`${label} is invalid.`);
  }
  return value;
}

/** Ensure the two participants have one trainer and one trainee role. */
export function validateParticipantPair(
  trainer: SessionUser | undefined,
  trainee: SessionUser | undefined
): asserts trainer is SessionUser {
  if (!trainer || trainer.role !== "trainer") {
    throw new SessionValidationError("Choose a valid trainer.");
  }
  if (!trainee || trainee.role !== "trainee" || trainee.id === trainer.id) {
    throw new SessionValidationError("Choose a different valid trainee.");
  }
}

/** Parse an ISO date and reject invalid or non-finite timestamps. */
export function validateUtcInstant(value: string, label: string): number {
  if (typeof value !== "string" || !/^\d{4}-\d\d-\d\dT/.test(value)) {
    throw new SessionValidationError(`${label} must be a valid date and time.`);
  }
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) {
    throw new SessionValidationError(`${label} must be a valid date and time.`);
  }
  return timestamp;
}

/** Validate future scheduling and the positive duration/end-time relationship. */
export function validateSchedule(
  startAtUtc: string,
  durationMinutes: number,
  now = Date.now()
): string {
  const start = validateUtcInstant(startAtUtc, "Session start");
  if (start <= now) {
    throw new SessionValidationError("Choose a future session start time.");
  }
  if (!Number.isInteger(durationMinutes) || durationMinutes <= 0) {
    throw new SessionValidationError("Duration must be a positive number of minutes.");
  }
  return new Date(start + durationMinutes * 60_000).toISOString();
}

/** Check that a note is safe to persist and within the SDD's length limit. */
export function validateNoteText(text: string): string {
  if (typeof text !== "string") {
    throw new SessionValidationError("Enter note text.");
  }
  const trimmed = text.trim();
  if (trimmed.length === 0) {
    throw new SessionValidationError("Enter note text.");
  }
  if (trimmed.length > MAX_NOTE_LENGTH || /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(trimmed)) {
    throw new SessionValidationError("Notes must be 500 characters or fewer.");
  }
  return trimmed;
}

/** Resolve a supported media kind from MIME data and its filename extension. */
export function validateMediaKind(
  mimeType: string | null | undefined,
  uri: string
): SessionMediaKind {
  const normalized = mimeType?.toLowerCase();
  const lowerUri = uri.toLowerCase().split("?")[0];
  if (normalized && normalized !== "image/jpeg" && normalized !== "video/mp4") {
    throw new SessionValidationError("Choose a JPEG image or MP4 video.");
  }
  if (normalized === "image/jpeg" || (!normalized && (lowerUri.endsWith(".jpg") || lowerUri.endsWith(".jpeg")))) {
    return "image/jpeg";
  }
  if (normalized === "video/mp4" || (!normalized && lowerUri.endsWith(".mp4"))) {
    return "video/mp4";
  }
  throw new SessionValidationError("Choose a JPEG image or MP4 video.");
}

/** Validate a file's actual byte size against the aggregate session allowance. */
export function validateMediaSize(
  kind: SessionMediaKind,
  newBytes: number,
  existingBytes: number
): void {
  if (!Number.isSafeInteger(newBytes) || newBytes <= 0) {
    throw new SessionValidationError("The selected media file could not be read.");
  }
  const limit = kind === "image/jpeg" ? MAX_SESSION_IMAGE_BYTES : MAX_SESSION_VIDEO_BYTES;
  if (newBytes + existingBytes > limit) {
    const megabytes = kind === "image/jpeg" ? 25 : 100;
    throw new SessionValidationError(
      `This session can store up to ${megabytes} MB of ${kind === "image/jpeg" ? "JPEG images" : "MP4 video"}.`
    );
  }
}

/** Enforce that only one of the session's two participants can access content. */
export function assertSessionParticipant(
  session: TrainingSession | undefined,
  userId: string
): asserts session is TrainingSession {
  if (!session || (session.trainerId !== userId && session.traineeId !== userId)) {
    throw new SessionValidationError("This session is not available to your account.");
  }
}

/** Enforce author-only edits/deletes for notes and media. */
export function assertContentAuthor(
  authorId: string,
  userId: string,
  contentType: "note" | "media"
): void {
  if (authorId !== userId) {
    throw new SessionValidationError(`You can only change your own ${contentType}.`);
  }
}

/** Keep status values within the canonical request/session lifecycle. */
export function isSessionRole(value: unknown): value is SessionRole {
  return value === "trainer" || value === "trainee";
}

/** Validate a note record before including it in a local database write. */
export function validateNoteRecord(note: SessionNote): void {
  validateIdentifier(note.id, "Note id");
  validateIdentifier(note.sessionId, "Session id");
  validateIdentifier(note.authorId, "Author id");
  validateNoteText(note.text);
  validateUtcInstant(note.createdAtUtc, "Note creation time");
  validateUtcInstant(note.updatedAtUtc, "Note update time");
}
