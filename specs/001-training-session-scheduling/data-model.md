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

Mock users are demo identities, not Google or Apple accounts. A demo launch starts with its
configured mock user already signed in before the app opens. Logging out clears that identity
and returns to the existing provider sign-in prompt; a provider sign-in cannot authenticate as
a mock user.

## TrainingSession

Represents a requested or booked training session. This phase has one trainer and one trainee
per session. Either participant may initiate the request. A participant can access the session
on the one device holding its data.

| Field | Meaning | Rules |
|---|---|---|
| `id` | Stable session identity | Required and unique |
| `trainerId` | Trainer participant | Must reference a trainer |
| `traineeId` | Trainee participant | Must reference a trainee; distinct from trainer |
| `requestedById` | Participant who initiated the request | Must equal `trainerId` or `traineeId` |
| `startAtUtc` | Session start instant | Required; must be in the future when requested |
| `durationMinutes` | Planned session length | Required; positive integer |
| `endAtUtc` | Derived session end instant | `startAtUtc + durationMinutes`; never independently edited |
| `status` | Request lifecycle state | `pending`, `booked`, `declined`, or `cancelled` |
| `requestExpiresAtUtc` | Deadline for an invited participant to accept | Required for pending requests; set to 24 hours after creation; checked before reads or writes while pending; once reached, transition to `declined`, return declined status on reads, and reject attempted writes |
| `hiddenForParticipantIds` | Participants who removed the cancelled event from their own calendar | Each id must be a session participant; starts empty and applies only while status is `cancelled` |
| `expiresAtUtc` | Retention boundary | Event data is removed after the 12-month past/future window in SDD FS-06 |
| `createdAtUtc` | Creation instant | Required |
| `updatedAtUtc` | Last state update instant | Required |
| `isSample` | Seed-data marker | True for the two initial booked calendar events |

**Relationships and validation**:

- A session has one trainer and one trainee.
- A pending request and its status are visible to the session's two participants on the
  single device holding the data. Either participant may initiate it; the other participant
  accepts or declines. It becomes booked only after the invited participant accepts.
- Sessions may overlap in time. Overlapping sessions are allowed, and sessions where one ends exactly when another starts do not overlap.
- Before any read or write to a pending request, compare the current UTC time with `requestExpiresAtUtc`. If the deadline has passed, transition the request to `declined`; a read returns the declined status and a write is not applied. Declined requests do not become calendar events.
- Session details are accessible to either assigned participant in their demo/sign-in run on
  the one device; unrelated accounts cannot access them. This phase's feature rule overrides
  the wider SDD signed-in-user-only restriction.
- A booked session remains booked while a deletion request is pending. It becomes cancelled
  only after every participant approves. Rescheduling is out of scope.
- A cancelled session remains visible as a cancelled event to each participant until that
  participant adds their id to `hiddenForParticipantIds` from the event details. This does not
  remove the other participant's event or delete shared session data.
- Keep sessions within 12 months before and after the current month; remove session data after
  it leaves that window, following SDD FS-06. Delete the `TrainingSession` record and every
  associated `SessionDeletionRequest`, `SessionNote`, and `SessionMedia` metadata record, plus
  all associated local media files. Leave no dangling records or files.

## SessionDeletionRequest

Represents a participant's request to delete a booked session. It preserves the booked session
until the unanimous decision is complete.

| Field | Meaning | Rules |
|---|---|---|
| `id` | Stable request identity | Required and unique |
| `sessionId` | Requested session | Must reference a booked session |
| `requestedById` | Participant who initiated the request | Must be the trainer or trainee |
| `approvals` | Participant decisions | One decision per participant; all must approve to cancel |
| `status` | Request state | `pending`, `approved`, or `declined` |
| `createdAtUtc` | Request creation instant | Required |
| `updatedAtUtc` | Last decision update instant | Required |

When all participants approve, set the request to `approved` and the session to `cancelled`.
If any participant declines, set the request to `declined` and leave the session `booked`.

## SessionNote

Represents a note supplied by a participant for a session. A participant may create notes for
the same session; each note remains associated with its author.

| Field | Meaning | Rules |
|---|---|---|
| `id` | Stable note identity | Required and unique |
| `sessionId` | Associated session | Must reference an existing session |
| `authorId` | Participant who wrote the note | Must be the trainer or trainee on the session |
| `text` | Note content | At most 500 ASCII characters per participant; validated against cyberattack and content rules |
| `createdAtUtc` | Creation instant | Required |
| `updatedAtUtc` | Last edit instant | Required |

The other session participant can view a saved note. A participant cannot read notes on a
session they do not participate in. The mock trainee can view participant notes only in a demo
run on the same device with that trainee set as the signed-in user before startup.
Only the note's author can edit or delete it, following SDD FS-20.

## SessionMedia

Represents a photo or video attachment and its app-private file.

| Field | Meaning | Rules |
|---|---|---|
| `id` | Stable media identity | Required and unique |
| `sessionId` | Associated session | Must reference an existing session |
| `authorId` | Participant who added the media | Must be the trainer or trainee on the session |
| `kind` | Media type | JPEG image or MP4 video only |
| `localUri` | App-private file reference | Required; must point to a successfully saved local file |
| `sizeBytes` | Stored file size | Required; within configured per-session limits |
| `approvalStatus` | Participant approval lifecycle | `pending` or `approved` |
| `approvedByIds` | Participants who approved the current media version | Includes the uploader; approved only when every session participant is included; clear prior approvals and include the uploader again whenever media is updated |
| `createdAtUtc` | Upload instant | Required |

The uploader's submission counts as that participant's approval. A staged upload is available
in the participant approval queue but is not shown as session content until all participants
approve it. Approved media is visible to both participants during their sign-in/demo runs on
the same device.
The combined image size for a session must not exceed 25 MB; combined video size must not
exceed 100 MB. Unsupported type, invalid content, exceeded combined limit, or failed local
write must leave no accepted attachment record. If file copy succeeds but metadata save fails,
delete the unreferenced copy. Keep the previous versioned metadata record until a schema upgrade
validates; on upgrade failure restore the previous record and leave media files untouched.
Only the media author can edit or delete its metadata, following SDD FS-20. Updating media resets `approvalStatus` to `pending` and `approvedByIds` to the uploader only; the updated media stays unavailable as session content until every session participant has approved the current version. When a session
leaves the retention window, remove associated media files without leaving dangling records.
Cancellation alone changes the session state and does not erase participant content.

## Seed data

- Three users: `wondertwinone1@gmail.com` (trainer), plus two clearly labeled mock trainees.
- Two booked sample sessions with valid, non-overlapping date ranges and participant references.
- Seed creation must be idempotent so reopening the app does not duplicate sample records.
