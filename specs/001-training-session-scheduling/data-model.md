# Data Model: Training Session Scheduling

All records are local to one device in this phase and cannot be accessed from another device.
Persist dates as UTC instants and format them for display using the device timezone. Persist
records with a schema version so an upgrade can reject or recover from an incompatible record
rather than silently losing data.

## User

Represents an account that may participate in a session.

| Field | Meaning | Rules |
|---|---|---|
| `id` | Stable local identity | Required and unique |
| `email` | Account email when applicable | `wondertwinone1@gmail.com` is the trainer account |
| `displayName` | Name shown in the calendar | Required; mock profiles are clearly labeled |
| `role` | Fixed role for this phase | `trainer` or `trainee`; named account is trainer, both mock users are trainees |
| `isMock` | Indicates seeded mock profile | True for the two trainees |

## TrainingSession

Represents a requested or booked training session. This phase has one trainer and one trainee
per session. A signed-in participant can access the session on the one device holding its data.

| Field | Meaning | Rules |
|---|---|---|
| `id` | Stable session identity | Required and unique |
| `trainerId` | User requesting the session | Must reference a trainer |
| `traineeId` | User invited to the session | Must reference a trainee; distinct from trainer |
| `startAtUtc` | Session start instant | Required; must be in the future when requested |
| `endAtUtc` | Session end instant | Required; later than start |
| `status` | Request lifecycle state | `pending`, `booked`, or `declined`; no cancellation state in this phase |
| `createdAtUtc` | Creation instant | Required |
| `updatedAtUtc` | Last state update instant | Required |
| `isSample` | Seed-data marker | True for the two initial booked calendar events |

**Relationships and validation**:

- A session has one trainer and one trainee.
- A pending request and its status are visible to the session's two participants on the
  single device holding the data. It becomes booked only after trainee acceptance, or declined
  after trainee decline.
- Acceptance is rejected if either participant has an overlapping booked session.
- Booked sessions cannot be cancelled or rescheduled in this phase.

## SessionNote

Represents a note supplied by a participant for a session. A participant may create notes for
the same session; each note remains associated with its author.

| Field | Meaning | Rules |
|---|---|---|
| `id` | Stable note identity | Required and unique |
| `sessionId` | Associated session | Must reference an existing session |
| `authorId` | Participant who wrote the note | Must be the trainer or trainee on the session |
| `text` | Note content | Validated against applicable content rules |
| `createdAtUtc` | Creation instant | Required |
| `updatedAtUtc` | Last edit instant | Required |

The other session participant can view a saved note. A participant cannot read notes on a
session they do not participate in. The mock trainee can view participant notes only in a demo
run on the same device with that trainee set as the signed-in user before startup.

## SessionMedia

Represents a photo or video attachment and its app-private file.

| Field | Meaning | Rules |
|---|---|---|
| `id` | Stable media identity | Required and unique |
| `sessionId` | Associated session | Must reference an existing session |
| `authorId` | Participant who added the media | Must be the trainer or trainee on the session |
| `kind` | Media type | An image or video type supported by the first-phase product rules |
| `localUri` | App-private file reference | Required; must point to a successfully saved local file |
| `sizeBytes` | Stored file size | Required; within configured per-session limits |
| `createdAtUtc` | Upload instant | Required |

Media is visible to both participants when they are signed in during demo runs on the same
device. Unsupported type, invalid
content, exceeded configured combined limit, or failed local write must leave no accepted
attachment record.

## Seed data

- Three users: `wondertwinone1@gmail.com` (trainer), plus two clearly labeled mock trainees.
- Two booked sample sessions with valid, non-overlapping date ranges and participant references.
- Seed creation must be idempotent so reopening the app does not duplicate sample records.
