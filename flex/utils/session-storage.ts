/**
 * Versioned, single-device session persistence. Each database write preserves
 * the last usable record and restores it if the new record cannot be verified.
 * File cleanup happens only after metadata persistence succeeds.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as FileSystem from "expo-file-system/legacy";
import {
  createEmptySessionDatabase,
  SESSION_SCHEMA_VERSION,
  type SessionDatabase,
} from "./session-model";

const DATABASE_KEY = "@flex/session-database";
const BACKUP_KEY = "@flex/session-database-previous";

let lockTail: Promise<void> = Promise.resolve();

/** Serialize read/modify/write cycles so concurrent local actions do not clobber records. */
async function withDatabaseLock<T>(work: () => Promise<T>): Promise<T> {
  let release: () => void = () => undefined;
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });
  const previous = lockTail;
  lockTail = previous.then(() => current);
  await previous;
  try {
    return await work();
  } finally {
    release();
  }
}

/** Confirm the minimum structure required before a stored record is trusted. */
function isSessionDatabase(value: unknown): value is SessionDatabase {
  if (!value || typeof value !== "object") return false;
  const record = value as Partial<SessionDatabase>;
  return (
    record.schemaVersion === SESSION_SCHEMA_VERSION &&
    Array.isArray(record.users) &&
    Array.isArray(record.sessions) &&
    Array.isArray(record.deletionRequests) &&
    Array.isArray(record.notes) &&
    Array.isArray(record.media) &&
    Array.isArray(record.pendingFileCleanupUris) &&
    typeof record.updatedAtUtc === "string"
  );
}

/** Recognize the prior schema so its additive cleanup queue can be upgraded safely. */
function isLegacySessionDatabase(value: unknown): value is Omit<SessionDatabase, "pendingFileCleanupUris"> & { schemaVersion: 1 } {
  if (!value || typeof value !== "object") return false;
  const record = value as Partial<SessionDatabase>;
  return record.schemaVersion === 1 && Array.isArray(record.users) &&
    Array.isArray(record.sessions) && Array.isArray(record.deletionRequests) &&
    Array.isArray(record.notes) && Array.isArray(record.media) &&
    typeof record.updatedAtUtc === "string";
}

/** Upgrade schema v1 by adding the media-cleanup retry queue. */
async function migrateLegacyDatabaseUnlocked(
  legacy: Omit<SessionDatabase, "pendingFileCleanupUris"> & { schemaVersion: 1 }
): Promise<SessionDatabase> {
  const migrated: SessionDatabase = {
    ...legacy,
    schemaVersion: SESSION_SCHEMA_VERSION,
    pendingFileCleanupUris: [],
  };
  // writeDatabaseUnlocked retains v1 as the rollback copy and restores it on failure.
  await writeDatabaseUnlocked(migrated);
  return migrated;
}

/** Read and validate the current record, falling back to the last verified copy. */
async function readDatabaseUnlocked(): Promise<SessionDatabase> {
  const raw = await AsyncStorage.getItem(DATABASE_KEY);
  if (!raw) return createEmptySessionDatabase();
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    parsed = null;
  }
  if (isSessionDatabase(parsed)) return parsed;
  if (isLegacySessionDatabase(parsed)) return migrateLegacyDatabaseUnlocked(parsed);

  {
    const backup = await AsyncStorage.getItem(BACKUP_KEY);
    if (backup) {
      let parsedBackup: unknown;
      try { parsedBackup = JSON.parse(backup); } catch { parsedBackup = null; }
      if (isSessionDatabase(parsedBackup)) {
        await AsyncStorage.setItem(DATABASE_KEY, backup);
        return parsedBackup;
      }
      if (isLegacySessionDatabase(parsedBackup)) {
        // Restore the valid old record first; the following migration remains rollback-safe.
        await AsyncStorage.setItem(DATABASE_KEY, backup);
        return migrateLegacyDatabaseUnlocked(parsedBackup);
      }
    }
    throw new Error("Local session data could not be read or recovered from its previous version.");
  }
}

/** Verify and store a complete database while retaining a rollback copy. */
async function writeDatabaseUnlocked(next: SessionDatabase): Promise<void> {
  const previous = await AsyncStorage.getItem(DATABASE_KEY);
  if (previous) await AsyncStorage.setItem(BACKUP_KEY, previous);
  try {
    const serialized = JSON.stringify({
      ...next,
      pendingFileCleanupUris: Array.isArray(next.pendingFileCleanupUris)
        ? [...new Set(next.pendingFileCleanupUris)]
        : [],
      schemaVersion: SESSION_SCHEMA_VERSION,
      updatedAtUtc: new Date().toISOString(),
    });
    await AsyncStorage.setItem(DATABASE_KEY, serialized);
    const verified: unknown = JSON.parse((await AsyncStorage.getItem(DATABASE_KEY)) ?? "null");
    if (!isSessionDatabase(verified)) throw new Error("Saved session data did not validate.");
  } catch (error) {
    if (previous) {
      await AsyncStorage.setItem(DATABASE_KEY, previous);
    } else {
      await AsyncStorage.removeItem(DATABASE_KEY);
    }
    throw new Error(`Session data could not be saved: ${String(error)}`);
  }
}

/** Return a deep copy suitable for safe mutation without altering stored state. */
function cloneDatabase(database: SessionDatabase): SessionDatabase {
  return JSON.parse(JSON.stringify(database)) as SessionDatabase;
}

/** Remove a private local media file, treating an already missing file as removed. */
export async function removeLocalMediaFile(uri: string): Promise<void> {
  const root = FileSystem.documentDirectory;
  const mediaRoot = root ? `${root}flex-session-media/` : "";
  if (!mediaRoot || !uri.startsWith(mediaRoot)) {
    throw new Error("Refusing to remove a file outside Flex session media storage.");
  }
  try {
    await FileSystem.deleteAsync(uri, { idempotent: true });
  } catch (error) {
    throw new Error(`Local media file could not be removed: ${String(error)}`);
  }
}

/** Calculate the 12-month past/future retention window using calendar months. */
function isOutsideRetentionWindow(
  session: SessionDatabase["sessions"][number],
  now = new Date()
): boolean {
  const oldest = new Date(now.getFullYear(), now.getMonth() - 12, 1).getTime();
  const newest = new Date(now.getFullYear(), now.getMonth() + 13, 0, 23, 59, 59, 999).getTime();
  const start = Date.parse(session.startAtUtc);
  const retentionExpired = session.expiresAtUtc
    ? Date.parse(session.expiresAtUtc) <= now.getTime()
    : start < oldest;
  return !Number.isFinite(start) || retentionExpired || start > newest;
}

/** Read records and remove sessions outside the 12-month window with their metadata and files. */
export async function getSessionDatabase(): Promise<SessionDatabase> {
  return withDatabaseLock(async () => {
    const database = await readDatabaseUnlocked();
    await flushPendingFileCleanupUnlocked(database);
    const expiredSessions = database.sessions.filter((session) =>
      isOutsideRetentionWindow(session)
    );
    if (expiredSessions.length === 0) return database;

    const expiredIds = new Set(expiredSessions.map((session) => session.id));
    const expiredMedia = database.media.filter((media) => expiredIds.has(media.sessionId));
    const updated = cloneDatabase(database);
    updated.sessions = updated.sessions.filter((session) => !expiredIds.has(session.id));
    updated.deletionRequests = updated.deletionRequests.filter(
      (request) => !expiredIds.has(request.sessionId)
    );
    updated.notes = updated.notes.filter((note) => !expiredIds.has(note.sessionId));
    updated.media = updated.media.filter((media) => !expiredIds.has(media.sessionId));
    updated.pendingFileCleanupUris.push(...expiredMedia.map((media) => media.localUri));
    await writeDatabaseUnlocked(updated);
    await flushPendingFileCleanupUnlocked(updated);
    return updated;
  });
}

/** Apply a validated atomic local-record update. */
export async function updateSessionDatabase<T>(
  update: (database: SessionDatabase) => T | Promise<T>
): Promise<T> {
  return withDatabaseLock(async () => {
    const database = await readDatabaseUnlocked();
    const draft = cloneDatabase(database);
    await flushPendingFileCleanupUnlocked(draft);
    // Retention runs before every operation, not only explicit database reads.
    const expiredIds = new Set(
      draft.sessions
        .filter((session) => isOutsideRetentionWindow(session))
        .map((session) => session.id)
    );
    const expiredMedia = draft.media.filter((media) => expiredIds.has(media.sessionId));
    if (expiredIds.size > 0) {
      draft.sessions = draft.sessions.filter((session) => !expiredIds.has(session.id));
      draft.deletionRequests = draft.deletionRequests.filter((request) => !expiredIds.has(request.sessionId));
      draft.notes = draft.notes.filter((note) => !expiredIds.has(note.sessionId));
      draft.media = draft.media.filter((media) => !expiredIds.has(media.sessionId));
      draft.pendingFileCleanupUris.push(...expiredMedia.map((media) => media.localUri));
    }
    const result = await update(draft);
    await writeDatabaseUnlocked(draft);
    await flushPendingFileCleanupUnlocked(draft);
    return result;
  });
}

/** Persist an explicit full seed or cleanup record through the same rollback guard. */
export async function replaceSessionDatabase(database: SessionDatabase): Promise<void> {
  return withDatabaseLock(() => writeDatabaseUnlocked(database));
}

/** Queue cleanup after metadata changes so failed removal never forgets its retry path. */
export async function scheduleLocalMediaCleanup(uri: string): Promise<void> {
  await updateSessionDatabase((database) => {
    if (!database.pendingFileCleanupUris.includes(uri)) {
      database.pendingFileCleanupUris.push(uri);
    }
  });
}

/** Retry queued file deletions; retain failed paths for the next database operation. */
async function flushPendingFileCleanupUnlocked(database: SessionDatabase): Promise<void> {
  let changed = false;
  for (const uri of [...database.pendingFileCleanupUris]) {
    try {
      await removeLocalMediaFile(uri);
      database.pendingFileCleanupUris = database.pendingFileCleanupUris.filter((item) => item !== uri);
      changed = true;
    } catch {
      // The URI remains queued and will be retried on the next local operation.
    }
  }
  if (changed) await writeDatabaseUnlocked(database);
}
