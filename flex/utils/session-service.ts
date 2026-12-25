/**
 * Local training-session request lifecycle. Requests are idempotent when the
 * caller reuses an id, overlapping sessions are allowed, and pending deadlines
 * are checked before every session read or write.
 */
import { randomUUID } from "expo-crypto";
import { sessionRetentionExpiry, type SessionDatabase, type SessionRole, type TrainingSession } from "./session-model";
import { updateSessionDatabase } from "./session-storage";
import { findSessionUser, otherSessionRole } from "./session-demo-users";
import {
  assertSessionParticipant,
  SessionValidationError,
  validateIdentifier,
  validateSchedule,
} from "./session-validation";

/** Transition all elapsed invitations before serving session reads. */
function expirePendingRequests(database: SessionDatabase, now = Date.now()): void {
  for (const session of database.sessions) {
    if (
      session.status === "pending" &&
      session.requestExpiresAtUtc &&
      Date.parse(session.requestExpiresAtUtc) <= now
    ) {
      session.status = "declined";
      session.updatedAtUtc = new Date(now).toISOString();
    }
  }
}

/** Find and authorize an existing session after deadline processing. */
function getAuthorizedSession(
  database: SessionDatabase,
  sessionId: string,
  userId: string
): TrainingSession {
  const session = database.sessions.find((item) => item.id === sessionId);
  assertSessionParticipant(session, userId);
  return session;
}

/** Return a participant's sessions and persist automatic declines first. */
export async function listSessionsForUser(userId: string): Promise<TrainingSession[]> {
  validateIdentifier(userId, "User id");
  return updateSessionDatabase((database) => {
    expirePendingRequests(database);
    return database.sessions
      .filter(
        (session) =>
          (session.trainerId === userId || session.traineeId === userId) &&
          session.status !== "declined" &&
          !(
            session.status === "cancelled" &&
            session.hiddenForParticipantIds.includes(userId)
          )
      )
      .sort((left, right) => left.startAtUtc.localeCompare(right.startAtUtc));
  });
}

/** Return one participant-visible session, including an expired request as declined. */
export async function getSessionForUser(
  sessionId: string,
  userId: string
): Promise<TrainingSession> {
  validateIdentifier(sessionId, "Session id");
  validateIdentifier(userId, "User id");
  return updateSessionDatabase((database) => {
    expirePendingRequests(database);
    return getAuthorizedSession(database, sessionId, userId);
  });
}

/** Create or recover an idempotent pending request from either participant role. */
export async function createSessionRequest(
  requestedById: string,
  invitedUserId: string,
  startAtUtc: string,
  durationMinutes: number,
  requestId = randomUUID()
): Promise<TrainingSession> {
  validateIdentifier(requestedById, "Requester id");
  validateIdentifier(invitedUserId, "Invited participant id");
  validateIdentifier(requestId, "Request id");
  const createdAtUtc = new Date().toISOString();

  return updateSessionDatabase((database) => {
    expirePendingRequests(database);
    const prior = database.sessions.find((session) => session.id === requestId);
    if (prior) {
      assertSessionParticipant(prior, requestedById);
      return prior;
    }
    // Validate only new requests; a timed-out retry can recover an existing request
    // even if its original requested start time has since passed.
    const endAtUtc = validateSchedule(startAtUtc, durationMinutes);
    const requester = findSessionUser(requestedById);
    const invited = findSessionUser(invitedUserId);
    if (!requester || !invited || requester.id === invited.id) {
      throw new SessionValidationError("Choose two different Flex participants.");
    }
    const expectedRole: SessionRole = otherSessionRole(requester.role);
    if (invited.role !== expectedRole) {
      throw new SessionValidationError("Choose an available user of the other role.");
    }

    const trainer = requester.role === "trainer" ? requester : invited;
    const trainee = requester.role === "trainee" ? requester : invited;
    const session: TrainingSession = {
      id: requestId,
      trainerId: trainer.id,
      traineeId: trainee.id,
      requestedById,
      startAtUtc: new Date(Date.parse(startAtUtc)).toISOString(),
      durationMinutes,
      endAtUtc,
      status: "pending",
      requestExpiresAtUtc: new Date(Date.parse(createdAtUtc) + 24 * 60 * 60 * 1000).toISOString(),
      hiddenForParticipantIds: [],
      createdAtUtc,
      updatedAtUtc: createdAtUtc,
      isSample: false,
      expiresAtUtc: sessionRetentionExpiry(new Date(Date.parse(startAtUtc)).toISOString()),
    };
    database.sessions.push(session);
    return session;
  });
}

/** Accept a request if it is still pending and the caller is the invitee. */
export async function acceptSessionRequest(
  sessionId: string,
  userId: string
): Promise<TrainingSession> {
  await updateSessionDatabase((database) => expirePendingRequests(database));
  return updateSessionDatabase((database) => {
    const session = getAuthorizedSession(database, sessionId, userId);
    if (session.status === "declined") {
      throw new SessionValidationError("This request has expired or was declined.");
    }
    if (session.status !== "pending") {
      throw new SessionValidationError("This request is no longer pending.");
    }
    if (session.requestedById === userId) {
      throw new SessionValidationError("The invited participant must accept this request.");
    }
    session.status = "booked";
    session.updatedAtUtc = new Date().toISOString();
    return session;
  });
}

/** Decline a request if it is still pending and the caller is the invitee. */
export async function declineSessionRequest(
  sessionId: string,
  userId: string
): Promise<TrainingSession> {
  await updateSessionDatabase((database) => expirePendingRequests(database));
  return updateSessionDatabase((database) => {
    const session = getAuthorizedSession(database, sessionId, userId);
    if (session.status === "declined") {
      throw new SessionValidationError("This request has expired or was declined.");
    }
    if (session.status !== "pending") {
      throw new SessionValidationError("This request is no longer pending.");
    }
    if (session.requestedById === userId) {
      throw new SessionValidationError("Only the invited participant can decline this request.");
    }
    session.status = "declined";
    session.updatedAtUtc = new Date().toISOString();
    return session;
  });
}

/** Hide an already-cancelled event for just the requesting participant. */
export async function hideCancelledSession(
  sessionId: string,
  userId: string
): Promise<void> {
  await updateSessionDatabase((database) => {
    const session = getAuthorizedSession(database, sessionId, userId);
    if (session.status !== "cancelled") {
      throw new SessionValidationError("Only a cancelled session can be removed from a calendar.");
    }
    if (!session.hiddenForParticipantIds.includes(userId)) {
      session.hiddenForParticipantIds.push(userId);
      session.updatedAtUtc = new Date().toISOString();
    }
  });
}

/** Return a user's role for session-form defaults. */
export function getSessionUserRole(userId: string): SessionRole | undefined {
  return findSessionUser(userId)?.role;
}

