/**
 * Participant-approved session cancellation. A booked session remains booked
 * until both participants approve; any decline clears the pending request.
 */
import { randomUUID } from "expo-crypto";
import type { SessionDeletionRequest } from "./session-model";
import { updateSessionDatabase } from "./session-storage";
import { assertSessionParticipant, SessionValidationError } from "./session-validation";

/** Create or return a participant's pending cancellation request. */
export async function requestSessionDeletion(
  sessionId: string,
  requesterId: string
): Promise<SessionDeletionRequest> {
  return updateSessionDatabase((database) => {
    const session = database.sessions.find((item) => item.id === sessionId);
    assertSessionParticipant(session, requesterId);
    if (session.status !== "booked") {
      throw new SessionValidationError("Only a booked session can be cancelled.");
    }
    const existing = database.deletionRequests.find(
      (request) => request.sessionId === sessionId && request.status === "pending"
    );
    if (existing) return existing;
    const request: SessionDeletionRequest = {
      id: randomUUID(),
      sessionId,
      requestedById: requesterId,
      approvals: {
        [session.trainerId]: requesterId === session.trainerId ? "approved" : "pending",
        [session.traineeId]: requesterId === session.traineeId ? "approved" : "pending",
      },
      status: "pending",
      createdAtUtc: new Date().toISOString(),
      updatedAtUtc: new Date().toISOString(),
    };
    database.deletionRequests.push(request);
    return request;
  });
}

/** Record an approval or decline and cancel only after unanimous approval. */
export async function respondToSessionDeletion(
  requestId: string,
  userId: string,
  decision: "approved" | "declined"
): Promise<SessionDeletionRequest> {
  return updateSessionDatabase((database) => {
    const request = database.deletionRequests.find((item) => item.id === requestId);
    if (!request) throw new SessionValidationError("Cancellation request was not found.");
    const session = database.sessions.find((item) => item.id === request.sessionId);
    assertSessionParticipant(session, userId);
    if (request.status !== "pending") return request;
    request.approvals[userId] = decision;
    request.updatedAtUtc = new Date().toISOString();
    if (decision === "declined") {
      request.status = "declined";
      session.status = "booked";
    } else if (
      request.approvals[session.trainerId] === "approved" &&
      request.approvals[session.traineeId] === "approved"
    ) {
      request.status = "approved";
      session.status = "cancelled";
      session.hiddenForParticipantIds = [];
    }
    session.updatedAtUtc = new Date().toISOString();
    return request;
  });
}

/** Return the current pending deletion request, if there is one. */
export async function getPendingDeletionRequest(
  sessionId: string,
  userId: string
): Promise<SessionDeletionRequest | undefined> {
  return updateSessionDatabase((database) => {
    const session = database.sessions.find((item) => item.id === sessionId);
    assertSessionParticipant(session, userId);
    return database.deletionRequests.find(
      (request) => request.sessionId === sessionId && request.status === "pending"
    );
  });
}
