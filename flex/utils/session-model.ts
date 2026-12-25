/**
 * Canonical local records for training sessions, their participants, and shared content.
 * Dates are stored as UTC instants and formatted in the device's current time zone.
 */

/** A user's fixed role in the first Flex scheduling phase. */
export type SessionRole = "trainer" | "trainee";

/** Lifecycle states for an invitation or a scheduled training session. */
export type SessionStatus = "pending" | "booked" | "declined" | "cancelled";

/** User identities used by session authorization and local demo sign-in. */
export interface SessionUser {
  id: string;
  email: string;
  displayName: string;
  role: SessionRole;
  isMock: boolean;
}

/** A requested or booked meeting between exactly one trainer and trainee. */
export interface TrainingSession {
  id: string;
  trainerId: string;
  traineeId: string;
  requestedById: string;
  startAtUtc: string;
  durationMinutes: number;
  endAtUtc: string;
  status: SessionStatus;
  /** Required while pending; set to createdAtUtc plus 24 hours. */
  requestExpiresAtUtc: string | null;
  /** Participants who independently removed a cancelled event from their calendar. */
  hiddenForParticipantIds: string[];
  createdAtUtc: string;
  updatedAtUtc: string;
  isSample: boolean;
  /** Retention-window marker, not the pending-request response deadline. */
  expiresAtUtc: string | null;
}

/** Per-participant decision for a request to cancel a booked session. */
export type ParticipantDecision = "pending" | "approved" | "declined";

/** A unanimous deletion request for a booked session. */
export interface SessionDeletionRequest {
  id: string;
  sessionId: string;
  requestedById: string;
  approvals: Record<string, ParticipantDecision>;
  status: "pending" | "approved" | "declined";
  createdAtUtc: string;
  updatedAtUtc: string;
}

/** A participant-authored note attached to a session. */
export interface SessionNote {
  id: string;
  sessionId: string;
  authorId: string;
  text: string;
  createdAtUtc: string;
  updatedAtUtc: string;
}

/** Supported media formats in local session storage. */
export type SessionMediaKind = "image/jpeg" | "video/mp4";

/** A private on-device media file and approvals for its current version. */
export interface SessionMedia {
  id: string;
  sessionId: string;
  authorId: string;
  kind: SessionMediaKind;
  localUri: string;
  sizeBytes: number;
  approvalStatus: "pending" | "approved";
  approvedByIds: string[];
  createdAtUtc: string;
}

/** Complete schema-versioned database persisted in AsyncStorage. */
export interface SessionDatabase {
  schemaVersion: number;
  users: SessionUser[];
  sessions: TrainingSession[];
  deletionRequests: SessionDeletionRequest[];
  notes: SessionNote[];
  media: SessionMedia[];
  /** Private file paths awaiting retry after a failed cleanup operation. */
  pendingFileCleanupUris: string[];
  updatedAtUtc: string;
}

/** Current local record format. Increment only with an explicit reversible upgrade. */
export const SESSION_SCHEMA_VERSION = 2;

/** Calculate an event's one-year past-retention boundary from its start instant. */
export function sessionRetentionExpiry(startAtUtc: string): string {
  const expiry = new Date(startAtUtc);
  expiry.setUTCFullYear(expiry.getUTCFullYear() + 1);
  return expiry.toISOString();
}

/** Create an empty versioned database before seed records are added. */
export function createEmptySessionDatabase(): SessionDatabase {
  return {
    schemaVersion: SESSION_SCHEMA_VERSION,
    users: [],
    sessions: [],
    deletionRequests: [],
    notes: [],
    media: [],
    pendingFileCleanupUris: [],
    updatedAtUtc: new Date().toISOString(),
  };
}
