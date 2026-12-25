/**
 * Local demonstration identities. They are not provider accounts and are never
 * accepted as identities from Google or Apple token responses.
 */
import type { SessionRole, SessionUser } from "./session-model";
import type { AuthUser } from "./middleware";

/** The named first-phase trainer account. */
export const TRAINER_USER: SessionUser = {
  id: "trainer-wondertwinone1",
  email: "wondertwinone1@gmail.com",
  displayName: "Flex Trainer",
  role: "trainer",
  isMock: false,
};

/** Two fixed mock trainees available to configured demo launches. */
export const MOCK_USERS: SessionUser[] = [
  {
    id: "mock-trainee-one",
    email: "trainee.one@flex.example",
    displayName: "Mock Trainee One",
    role: "trainee",
    isMock: true,
  },
  {
    id: "mock-trainee-two",
    email: "trainee.two@flex.example",
    displayName: "Mock Trainee Two",
    role: "trainee",
    isMock: true,
  },
];

/** Canonical identities seeded into the local session database. */
export const SESSION_USERS: SessionUser[] = [TRAINER_USER, ...MOCK_USERS];

/** Default configured demo identity used on emulator launch. */
export const DEFAULT_DEMO_USER_ID = MOCK_USERS[0].id;

/** Look up a seeded identity without trusting caller-provided profile fields. */
export function findSessionUser(userId: string): SessionUser | undefined {
  return SESSION_USERS.find((user) => user.id === userId);
}

/** Resolve a configured launch identity, falling back to the first mock trainee. */
export function getConfiguredDemoUser(configuredId?: string): SessionUser {
  const configured = configuredId ? findSessionUser(configuredId) : undefined;
  return configured?.isMock ? configured : MOCK_USERS[0];
}

/** Match provider identities that must never be accepted as mock accounts. */
export function isMockProviderIdentity(user: {
  id?: string;
  email?: string;
}): boolean {
  return MOCK_USERS.some(
    (mock) =>
      (user.id && user.id === mock.id) ||
      (user.email && user.email.toLowerCase() === mock.email.toLowerCase())
  );
}

/** Convert a canonical seed user to the shared auth-context shape. */
export function toAuthUser(user: SessionUser): AuthUser {
  return {
    id: user.id,
    email: user.email,
    name: user.displayName,
    isMock: user.isMock,
    role: user.role,
  };
}

/** Return the other participant role for a valid trainer/trainee pair. */
export function otherSessionRole(role: SessionRole): SessionRole {
  return role === "trainer" ? "trainee" : "trainer";
}
