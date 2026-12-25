/**
 * Participant-authorized local note operations. Notes are checked for length,
 * unsafe control characters, and the configured offensive-language rules.
 */
import { randomUUID } from "expo-crypto";
import type { SessionNote } from "./session-model";
import { assertTextAllowed } from "./content-screening";
import { getSessionForUser } from "./session-service";
import { updateSessionDatabase } from "./session-storage";
import {
  assertContentAuthor,
  assertSessionParticipant,
  SessionValidationError,
  validateNoteRecord,
  validateNoteText,
} from "./session-validation";

/** Require the session to be booked or cancelled before handling its notes. */
async function getReadableSession(sessionId: string, userId: string) {
  const session = await getSessionForUser(sessionId, userId);
  if (session.status === "declined") {
    throw new SessionValidationError("Declined requests do not have session notes.");
  }
  if (session.status === "pending") {
    throw new SessionValidationError("Notes are available after the request is accepted.");
  }
  return session;
}

/** List all notes for a participant-visible session. */
export async function listSessionNotes(
  sessionId: string,
  userId: string
): Promise<SessionNote[]> {
  await getReadableSession(sessionId, userId);
  return updateSessionDatabase((database) => {
    const session = database.sessions.find((item) => item.id === sessionId);
    assertSessionParticipant(session, userId);
    const notes = database.notes
      .filter((note) => note.sessionId === sessionId)
      .sort((left, right) => left.createdAtUtc.localeCompare(right.createdAtUtc));
    // Stored data is checked again before it is returned to any participant UI.
    for (const note of notes) {
      validateNoteText(note.text);
      assertTextAllowed(note.text);
    }
    return notes;
  });
}

/** Create a validated note and return its persisted record. */
export async function createSessionNote(
  sessionId: string,
  authorId: string,
  text: string
): Promise<SessionNote> {
  await getReadableSession(sessionId, authorId);
  const safeText = validateNoteText(text);
  assertTextAllowed(safeText);
  const now = new Date().toISOString();
  const note: SessionNote = {
    id: randomUUID(),
    sessionId,
    authorId,
    text: safeText,
    createdAtUtc: now,
    updatedAtUtc: now,
  };
  validateNoteRecord(note);
  return updateSessionDatabase((database) => {
    const session = database.sessions.find((item) => item.id === sessionId);
    assertSessionParticipant(session, authorId);
    database.notes.push(note);
    return note;
  });
}

/** Update only the author's own note after content checks succeed. */
export async function updateSessionNote(
  noteId: string,
  authorId: string,
  text: string
): Promise<SessionNote> {
  const safeText = validateNoteText(text);
  assertTextAllowed(safeText);
  return updateSessionDatabase((database) => {
    const note = database.notes.find((item) => item.id === noteId);
    if (!note) throw new SessionValidationError("This note no longer exists.");
    const session = database.sessions.find((item) => item.id === note.sessionId);
    assertSessionParticipant(session, authorId);
    assertContentAuthor(note.authorId, authorId, "note");
    if (session.status === "pending" || session.status === "declined") {
      throw new SessionValidationError("Notes cannot be changed for this request.");
    }
    note.text = safeText;
    note.updatedAtUtc = new Date().toISOString();
    return note;
  });
}

/** Remove only the author's own note from the session database. */
export async function removeSessionNote(noteId: string, authorId: string): Promise<void> {
  await updateSessionDatabase((database) => {
    const noteIndex = database.notes.findIndex((item) => item.id === noteId);
    if (noteIndex < 0) throw new SessionValidationError("This note no longer exists.");
    const note = database.notes[noteIndex];
    const session = database.sessions.find((item) => item.id === note.sessionId);
    assertSessionParticipant(session, authorId);
    assertContentAuthor(note.authorId, authorId, "note");
    if (session.status === "pending" || session.status === "declined") {
      throw new SessionValidationError("Notes cannot be changed for this request.");
    }
    database.notes.splice(noteIndex, 1);
  });
}
