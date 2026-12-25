/**
 * Idempotent local seed data for the named trainer, two mock trainees, and two
 * booked sample sessions. Sample dates are generated in the future at runtime.
 */
import { randomUUID } from "expo-crypto";
import { SESSION_USERS, TRAINER_USER, MOCK_USERS } from "./session-demo-users";
import { updateSessionDatabase } from "./session-storage";
import { sessionRetentionExpiry, type TrainingSession } from "./session-model";

/** Generate a future UTC instant at a stable local-calendar hour. */
function futureLocalInstant(daysAhead: number, hour = 10, minute = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
}

/** Add missing seed users and exactly two sample sessions without duplicates. */
export async function ensureSessionSeeds(): Promise<void> {
  await updateSessionDatabase((draft) => {
    for (const user of SESSION_USERS) {
      if (!draft.users.some((existing) => existing.id === user.id)) {
        draft.users.push({ ...user });
      }
    }
    const existingSamples = draft.sessions.filter((session) => session.isSample);
    for (const sample of existingSamples) {
      if (sample.id === "sample-training-session-two") {
        // Keep both initial sample events participant-visible to the configured demo.
        sample.traineeId = MOCK_USERS[0].id;
      }
    }
    if (existingSamples.length < 2) {
      const now = new Date().toISOString();
      const firstStart = futureLocalInstant(2, 10);
      const secondStart = futureLocalInstant(4, 14);
      const samples: TrainingSession[] = [
        {
          id: "sample-training-session-one",
          trainerId: TRAINER_USER.id,
          traineeId: MOCK_USERS[0].id,
          requestedById: TRAINER_USER.id,
          startAtUtc: firstStart,
          durationMinutes: 60,
          endAtUtc: new Date(Date.parse(firstStart) + 60 * 60_000).toISOString(),
          status: "booked",
          requestExpiresAtUtc: null,
          hiddenForParticipantIds: [],
          createdAtUtc: now,
          updatedAtUtc: now,
          isSample: true,
          expiresAtUtc: sessionRetentionExpiry(firstStart),
        },
        {
          id: "sample-training-session-two",
          trainerId: TRAINER_USER.id,
          // Both sample events are visible to the configured initial mock trainee.
          traineeId: MOCK_USERS[0].id,
          requestedById: TRAINER_USER.id,
          startAtUtc: secondStart,
          durationMinutes: 45,
          endAtUtc: new Date(Date.parse(secondStart) + 45 * 60_000).toISOString(),
          status: "booked",
          requestExpiresAtUtc: null,
          hiddenForParticipantIds: [],
          createdAtUtc: now,
          updatedAtUtc: now,
          isSample: true,
          expiresAtUtc: sessionRetentionExpiry(secondStart),
        },
      ];
      for (const sample of samples) {
        if (!draft.sessions.some((session) => session.id === sample.id)) {
          draft.sessions.push(sample);
        }
      }
    }
  });
}

/** Expose a stable generated id where callers need an idempotency key. */
export function createSessionId(): string {
  return randomUUID();
}
