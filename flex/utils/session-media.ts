/**
 * Private on-device media lifecycle: validate, stage, persist metadata, and
 * require current-version approval before media appears as session content.
 */
import { randomUUID } from "expo-crypto";
import * as FileSystem from "expo-file-system/legacy";
import type { SessionMedia, SessionMediaKind } from "./session-model";
import { getSessionForUser } from "./session-service";
import {
  getSessionDatabase,
  removeLocalMediaFile,
  scheduleLocalMediaCleanup,
  updateSessionDatabase,
} from "./session-storage";
import {
  assertContentAuthor,
  assertSessionParticipant,
  SessionValidationError,
  validateMediaKind,
  validateMediaSize,
} from "./session-validation";

/** A selected local image/video file and optional picker metadata. */
export interface SelectedSessionMedia {
  uri: string;
  mimeType?: string | null;
  fileName?: string | null;
}

/** Resolve a file extension from the validated MIME type. */
function extensionFor(kind: SessionMediaKind): string {
  return kind === "image/jpeg" ? "jpg" : "mp4";
}

/** Delete an unreferenced file or persist it in the local cleanup retry queue. */
async function cleanupOrSchedule(uri: string): Promise<void> {
  try {
    await removeLocalMediaFile(uri);
  } catch {
    await scheduleLocalMediaCleanup(uri);
  }
}

/** Ensure the private attachment directory exists before file staging. */
async function getMediaDirectory(): Promise<string> {
  const root = FileSystem.documentDirectory;
  if (!root) throw new SessionValidationError("Local media storage is unavailable.");
  const directory = `${root}flex-session-media/`;
  const info = await FileSystem.getInfoAsync(directory);
  if (!info.exists) await FileSystem.makeDirectoryAsync(directory, { intermediates: true });
  return directory;
}

/** Copy a source to a temporary private file and atomically move to its final name. */
async function stagePrivateFile(
  selected: SelectedSessionMedia,
  kind: SessionMediaKind,
  mediaId: string
): Promise<{ uri: string; sizeBytes: number }> {
  const directory = await getMediaDirectory();
  const extension = extensionFor(kind);
  const temporaryUri = `${directory}${mediaId}.staging.${extension}`;
  const finalUri = `${directory}${mediaId}.${extension}`;
  try {
    await FileSystem.copyAsync({ from: selected.uri, to: temporaryUri });
    const info = await FileSystem.getInfoAsync(temporaryUri);
    if (!info.exists || !info.size || !Number.isSafeInteger(info.size)) {
      throw new SessionValidationError("The selected media file could not be read.");
    }
    // Inspect file bytes after copy; picker metadata and filenames are untrusted hints.
    const signature = await FileSystem.readAsStringAsync(temporaryUri, {
      encoding: FileSystem.EncodingType.Base64,
      position: kind === "image/jpeg" ? 0 : 4,
      length: kind === "image/jpeg" ? 3 : 4,
    });
    const hasExpectedSignature = kind === "image/jpeg"
      ? signature.startsWith("/9j/")
      : signature.startsWith("ZnR5cA");
    if (!hasExpectedSignature) {
      throw new SessionValidationError("The selected file contents do not match a JPEG image or MP4 video.");
    }
    await FileSystem.moveAsync({ from: temporaryUri, to: finalUri });
    return { uri: finalUri, sizeBytes: info.size };
  } catch (error) {
    await cleanupOrSchedule(temporaryUri);
    await cleanupOrSchedule(finalUri);
    throw error instanceof SessionValidationError
      ? error
      : new SessionValidationError("Media could not be saved locally. No media was saved.");
  }
}

/** Require a session participant and reject content changes while the request is pending. */
async function requireContentSession(sessionId: string, userId: string) {
  const session = await getSessionForUser(sessionId, userId);
  if (session.status === "pending") {
    throw new SessionValidationError("Media is available after the session request is accepted.");
  }
  if (session.status === "declined") {
    throw new SessionValidationError("Declined requests do not have session media.");
  }
  return session;
}

/** Sum stored bytes for one media type, optionally omitting the item being replaced. */
function existingBytes(
  media: SessionMedia[],
  sessionId: string,
  kind: SessionMediaKind,
  excludeId?: string
): number {
  return media
    .filter(
      (item) =>
        item.sessionId === sessionId && item.kind === kind && item.id !== excludeId
    )
    .reduce((total, item) => total + item.sizeBytes, 0);
}

/** Save a new media item; it starts pending with uploader approval only. */
export async function addSessionMedia(
  sessionId: string,
  authorId: string,
  selected: SelectedSessionMedia
): Promise<SessionMedia> {
  await requireContentSession(sessionId, authorId);
  const kind = validateMediaKind(selected.mimeType, selected.fileName ?? selected.uri);
  const id = randomUUID();
  const stored = await stagePrivateFile(selected, kind, id);
  try {
    const media = await updateSessionDatabase((database) => {
      assertSessionParticipant(
        database.sessions.find((item) => item.id === sessionId),
        authorId
      );
      validateMediaSize(kind, stored.sizeBytes, existingBytes(database.media, sessionId, kind));
      const record: SessionMedia = {
        id,
        sessionId,
        authorId,
        kind,
        localUri: stored.uri,
        sizeBytes: stored.sizeBytes,
        approvalStatus: "pending",
        approvedByIds: [authorId],
        createdAtUtc: new Date().toISOString(),
      };
      database.media.push(record);
      return record;
    });
    return media;
  } catch (error) {
    await cleanupOrSchedule(stored.uri);
    throw error;
  }
}

/** Replace an author's media and clear approvals for the previous file version. */
export async function updateSessionMedia(
  mediaId: string,
  authorId: string,
  selected: SelectedSessionMedia
): Promise<SessionMedia> {
  const database = await getSessionDatabase();
  const prior = database.media.find((item) => item.id === mediaId);
  if (!prior) throw new SessionValidationError("This media item no longer exists.");
  assertContentAuthor(prior.authorId, authorId, "media");
  await requireContentSession(prior.sessionId, authorId);
  const kind = validateMediaKind(selected.mimeType, selected.fileName ?? selected.uri);
  // Use a version-specific path so a failed replacement never destroys the old file.
  const staged = await stagePrivateFile(selected, kind, `${mediaId}-${randomUUID()}`);
  try {
    const updated = await updateSessionDatabase((draft) => {
      const current = draft.media.find((item) => item.id === mediaId);
      if (!current) throw new SessionValidationError("This media item no longer exists.");
      assertContentAuthor(current.authorId, authorId, "media");
      validateMediaSize(
        kind,
        staged.sizeBytes,
        existingBytes(draft.media, current.sessionId, kind, current.id)
      );
      const oldUri = current.localUri;
      current.kind = kind;
      current.localUri = staged.uri;
      current.sizeBytes = staged.sizeBytes;
      current.approvalStatus = "pending";
      current.approvedByIds = [authorId];
      return { current, oldUri };
    });
    if (updated.oldUri !== staged.uri) {
      await cleanupOrSchedule(updated.oldUri);
    }
    return updated.current;
  } catch (error) {
    await cleanupOrSchedule(staged.uri);
    throw error;
  }
}

/** Remove an attachment only when the current participant uploaded it. */
export async function removeSessionMedia(mediaId: string, authorId: string): Promise<void> {
  const removed = await updateSessionDatabase((database) => {
    const index = database.media.findIndex((item) => item.id === mediaId);
    if (index < 0) throw new SessionValidationError("This media item no longer exists.");
    const media = database.media[index];
    const session = database.sessions.find((item) => item.id === media.sessionId);
    assertSessionParticipant(session, authorId);
    assertContentAuthor(media.authorId, authorId, "media");
    if (session.status === "pending" || session.status === "declined") {
      throw new SessionValidationError("Media cannot be changed for this request.");
    }
    database.media.splice(index, 1);
    return media;
  });
  await cleanupOrSchedule(removed.localUri);
}

/** List pending uploads for a participant's approval queue. */
export async function listPendingSessionMedia(
  sessionId: string,
  userId: string
): Promise<SessionMedia[]> {
  await requireContentSession(sessionId, userId);
  return updateSessionDatabase((database) => {
    const session = database.sessions.find((item) => item.id === sessionId);
    assertSessionParticipant(session, userId);
    return database.media.filter(
      (item) => item.sessionId === sessionId && item.approvalStatus === "pending"
    );
  });
}

/** List only approved media that is allowed to appear as session content. */
export async function listApprovedSessionMedia(
  sessionId: string,
  userId: string
): Promise<SessionMedia[]> {
  await requireContentSession(sessionId, userId);
  return updateSessionDatabase((database) => {
    const session = database.sessions.find((item) => item.id === sessionId);
    assertSessionParticipant(session, userId);
    return database.media.filter(
      (item) => item.sessionId === sessionId && item.approvalStatus === "approved"
    );
  });
}

/** Record approval for the current media version and publish after unanimity. */
export async function approveSessionMedia(
  mediaId: string,
  participantId: string
): Promise<SessionMedia> {
  const current = await getSessionDatabase();
  const item = current.media.find((media) => media.id === mediaId);
  if (!item) throw new SessionValidationError("This media item no longer exists.");
  await requireContentSession(item.sessionId, participantId);
  return updateSessionDatabase((database) => {
    const media = database.media.find((item) => item.id === mediaId);
    if (!media) throw new SessionValidationError("This media item no longer exists.");
    const session = database.sessions.find((item) => item.id === media.sessionId);
    assertSessionParticipant(session, participantId);
    if (!media.approvedByIds.includes(participantId)) media.approvedByIds.push(participantId);
    media.approvalStatus = [session.trainerId, session.traineeId].every((id) =>
      media.approvedByIds.includes(id)
    )
      ? "approved"
      : "pending";
    return media;
  });
}
