# Tasks: Training Session Scheduling

**Input**: Design documents from `specs/001-training-session-scheduling/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `quickstart.md`

**Tests**: No automated test-writing tasks are included. The specification requires a documented manual Google/Apple login and logout regression walkthrough (T023).

**Organization**: Tasks are grouped by user story. Each story has an independent acceptance checkpoint; the implementation may stop after any checkpoint.

## Format: `[ID] [P?] [Story] Description`

- `[P]` marks tasks that can run in parallel without editing the same files or depending on incomplete work.
- `[US#]` maps story tasks to the user story in `spec.md`.
- Every task identifies the files it creates or changes.

## Phase 1: Setup

**Purpose**: Add SDK-compatible local media capabilities and confirm the emulator target.

- [x] T001 Add Expo SDK 54-compatible `expo-file-system`, `expo-image-picker`, and `expo-video` dependencies with `npx expo install` in `flex/package.json` and `flex/package-lock.json`; configure needed picker/video plugins in `flex/app.json` and verify the generated Android emulator build uses API 36 compile and target settings.

---

## Phase 2: Foundational

**Purpose**: Establish canonical records, safe local storage, demo identities, and shared validation before story work.

- [x] T002 Define documented TypeScript types and schema-version constants in `flex/utils/session-model.ts`, implementing the canonical fields and constraints cited in `data-model.md`: `User.id`, `User.email`, `User.displayName`, `User.role`, `User.isMock`; `TrainingSession.id`, `TrainingSession.trainerId`, `TrainingSession.traineeId`, `TrainingSession.requestedById`, `TrainingSession.startAtUtc`, `TrainingSession.durationMinutes`, `TrainingSession.endAtUtc`, `TrainingSession.status`, `TrainingSession.requestExpiresAtUtc`, `TrainingSession.hiddenForParticipantIds`, `TrainingSession.createdAtUtc`, `TrainingSession.updatedAtUtc`, `TrainingSession.isSample`, `TrainingSession.expiresAtUtc`; `SessionDeletionRequest.id`, `SessionDeletionRequest.sessionId`, `SessionDeletionRequest.requestedById`, `SessionDeletionRequest.approvals`, `SessionDeletionRequest.status`, `SessionDeletionRequest.createdAtUtc`, `SessionDeletionRequest.updatedAtUtc`; `SessionNote.id`, `SessionNote.sessionId`, `SessionNote.authorId`, `SessionNote.text`, `SessionNote.createdAtUtc`, `SessionNote.updatedAtUtc`; `SessionMedia.id`, `SessionMedia.sessionId`, `SessionMedia.authorId`, `SessionMedia.kind`, `SessionMedia.localUri`, `SessionMedia.sizeBytes`, `SessionMedia.approvalStatus`, `SessionMedia.approvedByIds`, `SessionMedia.createdAtUtc`.
- [x] T003 Implement single-device structured record storage and versioned upgrades in `flex/utils/session-storage.ts`; when a session leaves the 12-month retention window, delete its `TrainingSession` record, every associated `SessionDeletionRequest`, `SessionNote`, and `SessionMedia` metadata record, and all associated local media files, following `data-model.md` (`TrainingSession.expiresAtUtc`, `SessionDeletionRequest.sessionId`, `SessionNote.sessionId`, `SessionMedia.sessionId`, `SessionMedia.localUri`). Retain the previous usable record until the new version validates, restore it on upgrade failure, and leave media files untouched during metadata rollback. This task depends on T001 and T002.
- [x] T004 [P] Define the named trainer and two mock trainee records in `flex/utils/session-demo-users.ts`, following `data-model.md` (`User.id`, `User.email`, `User.displayName`, `User.role`, `User.isMock`).
- [x] T005 Add configured mock-demo startup identity and demo logout handling in `flex/app/utils/authContext.tsx` and `flex/utils/session-demo-users.ts`; use `data-model.md` (`User.id`, `User.role`, `User.isMock`) for mock identity validation, bypass provider token restoration only for a configured demo launch, reject provider authentication as a mock user, and preserve existing provider login/logout semantics.
- [x] T006 [P] Implement shared session, participant, date/duration, note, and media metadata validation in `flex/utils/session-validation.ts` and a reusable two-minute timeout wrapper in `flex/utils/session-operation-timeout.ts`, following `data-model.md` (`TrainingSession.trainerId`, `TrainingSession.traineeId`, `TrainingSession.requestedById`, `TrainingSession.startAtUtc`, `TrainingSession.durationMinutes`, `TrainingSession.endAtUtc`, `TrainingSession.status`, `SessionNote.authorId`, `SessionNote.text`, `SessionMedia.authorId`, `SessionMedia.kind`, `SessionMedia.sizeBytes`); reject unsafe or invalid input at trust boundaries and use no dynamic SQL.

**Checkpoint**: Types, durable local records, initial identities, mock-demo auth boundaries, and shared validation are ready.

---

## Phase 3: User Story 1 - Schedule and view training sessions (Priority: P1) 🎯 MVP

**Goal**: Trainers and trainees can request sessions with an eligible user of the other role; the invited participant accepts or declines, all participants can approve cancellation, and participants can independently remove a cancelled event from their own calendar.

**Independent Test**: On one device, request future sessions from both trainer and trainee identities with positive durations, accept each as the invited participant, and confirm calculated end times and booked states. Verify overlapping and boundary-touching sessions are allowed. Request deletion and verify it remains booked until every participant approves, after which the cancelled event remains visible to both. Remove it from one participant's calendar and confirm it remains on the other participant's calendar. Confirm creation and calendar display resolve or time out within two minutes.

### Implementation for User Story 1

- [x] T007 [P] [US1] Implement local session request from either role, invited-participant accept/decline, allowed overlapping and boundary-touching sessions, the stored 24-hour request deadline, and participant-scoped removal of cancelled events in `flex/utils/session-service.ts`. Before every read or write to a pending request, check `TrainingSession.requestExpiresAtUtc`; if the deadline has passed, atomically mark it declined, return declined status on a read, and reject the attempted write. Declined requests MUST NOT create or appear as calendar events. Preserve late-timeout reconciliation. Follow `data-model.md` (`TrainingSession.id`, `TrainingSession.trainerId`, `TrainingSession.traineeId`, `TrainingSession.requestedById`, `TrainingSession.startAtUtc`, `TrainingSession.durationMinutes`, `TrainingSession.endAtUtc`, `TrainingSession.status`, `TrainingSession.requestExpiresAtUtc`, `TrainingSession.hiddenForParticipantIds`, `TrainingSession.createdAtUtc`, `TrainingSession.updatedAtUtc`, `TrainingSession.isSample`, `TrainingSession.expiresAtUtc`).
- [x] T008 [P] [US1] Implement the booked-session deletion request and unanimous approval/decline transitions in `flex/utils/session-deletion-service.ts`, following `data-model.md` (`SessionDeletionRequest.id`, `SessionDeletionRequest.sessionId`, `SessionDeletionRequest.requestedById`, `SessionDeletionRequest.approvals`, `SessionDeletionRequest.status`, `SessionDeletionRequest.createdAtUtc`, `SessionDeletionRequest.updatedAtUtc`, and `TrainingSession.status`); keep the session booked until all participant approvals exist.
- [x] T009 [P] [US1] Create the month calendar and visually distinct pending, booked, and cancelled states in `flex/components/SessionCalendar.tsx`; declined requests MUST NOT appear as calendar events. Format stored session instants in the device's current local time zone and, when the device time zone changes, display the same absolute session instants at their corresponding new local times without changing stored session times. Hide a cancelled event only for participants listed in `TrainingSession.hiddenForParticipantIds`, following `data-model.md` (`TrainingSession.startAtUtc`, `TrainingSession.endAtUtc`, `TrainingSession.status`, `TrainingSession.hiddenForParticipantIds`).
- [x] T010 [US1] Create a session request form usable by either role and accept/decline controls for the invited participant in `flex/components/SessionRequestForm.tsx`, using `data-model.md` (`TrainingSession.trainerId`, `TrainingSession.traineeId`, `TrainingSession.requestedById`, `TrainingSession.startAtUtc`, `TrainingSession.durationMinutes`, `TrainingSession.endAtUtc`, `TrainingSession.status`).
- [x] T011 [US1] Create participant session details, deletion approval controls, and a remove-from-my-calendar option for cancelled events in `flex/components/SessionDetails.tsx`, following `data-model.md` (`TrainingSession.id`, `TrainingSession.trainerId`, `TrainingSession.traineeId`, `TrainingSession.startAtUtc`, `TrainingSession.durationMinutes`, `TrainingSession.endAtUtc`, `TrainingSession.status`, `TrainingSession.hiddenForParticipantIds`, `SessionDeletionRequest.approvals`).
- [x] T012 [US1] Replace the native calendar demo with app-owned session loading, request/response, cancellation, participant-scoped cancelled-event removal, and details integration in `flex/app/(tabs)/calendar.tsx`; apply the two-minute timeout to calendar display and session creation, clear loading with a recoverable outcome, reconcile creation state before retry, and preserve the existing tab layout and login routes.

**Checkpoint**: Participants can request, accept, decline, view, and unanimously cancel sessions on the one device; duration determines end time, overlapping sessions are allowed, and expired pending requests are declined without creating calendar events.

---

## Phase 4: User Story 2 - Share session notes and media (Priority: P2)

**Goal**: Session participants can save and view participant-authored notes and supported local media, with input checks and per-session limits.

**Independent Test**: In separate participant demo runs on the same device, add and reopen a note, JPEG image, and MP4 video. Confirm an unrelated account cannot view them; verify a media upload remains pending and unavailable as session content until the other participant approves. Over-limit, unsupported, unsafe, or flagged content is rejected.

### Implementation for User Story 2

- [x] T013 [US2] Implement a documented on-device text screening module in `flex/utils/content-screening.ts` for swearing and derogatory terms; identify and document the selected rule source, coverage limits, and fail-closed behavior before text is accepted. Visual media review is provided by the participant approval workflow in T015.
- [x] T014 [P] [US2] Implement participant note creation, listing, editing, and deletion in `flex/utils/session-notes.ts`, enforcing participant authorization, author-only edits/deletes, the canonical text rule, and the content-screening module; follow `data-model.md` (`SessionNote.id`, `SessionNote.sessionId`, `SessionNote.authorId`, `SessionNote.text`, `SessionNote.createdAtUtc`, `SessionNote.updatedAtUtc`).
- [x] T015 [P] [US2] Implement media selection, actual MIME/type and byte-size validation, app-private staging, aggregate session limits, author-only media updates/removal, uploader approval, participant approval recording, and cleanup after failed file or metadata saves in `flex/utils/session-media.ts`; follow `data-model.md` (`SessionMedia.id`, `SessionMedia.sessionId`, `SessionMedia.authorId`, `SessionMedia.kind`, `SessionMedia.localUri`, `SessionMedia.sizeBytes`, `SessionMedia.approvalStatus`, `SessionMedia.approvedByIds`, `SessionMedia.createdAtUtc`). If any part of a local media write fails, fail the save operation, remove any partial file and metadata, and leave no media data saved. When media is updated, clear prior approvals and require the updated version to be approved by all session participants again; the uploader's update counts as that participant's approval. Keep the current version unavailable as session content until all approvals are recorded.
- [x] T016 [US2] Create the session notes interface in `flex/components/SessionNotes.tsx`, show authorship, connect supported author-only changes to `session-notes.ts`, and display validation/storage errors clearly.
- [x] T017 [US2] Create the session media selection and pending approval queue in `flex/components/SessionMedia.tsx`; let participants review each upload or updated version for symbolism offensive to certain groups, violence, and nudity, approve it, and view approved content using existing `expo-image` and `expo-video`; use `data-model.md` (`SessionMedia.approvalStatus`, `SessionMedia.approvedByIds`) to keep pending uploads and updated versions out of session content until all participants approve the current version. If any part of a local media write fails, show a window informing the user that the save failed and that no media data was saved. Clearly report rejected type, size, or storage failures.
- [x] T018 [US2] Integrate `SessionNotes.tsx` and `SessionMedia.tsx` into `flex/components/SessionDetails.tsx`; authorize every read/write using session participation, display media as session content only after all approvals, and retain approved media when a session is cancelled.

**Checkpoint**: Participants can save and view authorized notes and JPEG/MP4 media locally; invalid, unsafe, flagged, unsupported, and over-limit submissions are rejected.

---

## Phase 5: User Story 3 - Explore the initial sample experience (Priority: P3)

**Goal**: The first-phase app presents three initial users and two sample booked sessions.

**Independent Test**: Confirm the named trainer, two mock trainees, and exactly two sample booked sessions are present. Start a configured mock demo and confirm it is already signed in; mock provider sign-in is rejected and logout returns to the Google/Apple prompt.

### Implementation for User Story 3

- [x] T019 [P] [US3] Implement idempotent seed records for the two sample booked sessions in `flex/utils/session-seed.ts`, following `data-model.md` (`TrainingSession.id`, `TrainingSession.trainerId`, `TrainingSession.traineeId`, `TrainingSession.requestedById`, `TrainingSession.startAtUtc`, `TrainingSession.durationMinutes`, `TrainingSession.endAtUtc`, `TrainingSession.status`, `TrainingSession.hiddenForParticipantIds`, `TrainingSession.createdAtUtc`, `TrainingSession.updatedAtUtc`, `TrainingSession.isSample`, `TrainingSession.expiresAtUtc`).
- [x] T020 [US3] Load the seed data and expose the named trainer and mock trainee labels through `flex/app/(tabs)/calendar.tsx`, `flex/components/SessionCalendar.tsx`, and `flex/components/SessionRequestForm.tsx`, following `data-model.md` (`User.id`, `User.email`, `User.displayName`, `User.role`, `User.isMock`).

**Checkpoint**: The initial one-device dataset has three users and exactly two non-overlapping booked sample sessions without duplicates on restart.

---

## Phase 6: Polish and Cross-Cutting Concerns

**Purpose**: Document implementation decisions and verify the specified walkthroughs without adding a test framework.

- [x] T021 Document purpose, public types, validation boundaries, request-deadline enforcement, timeout/reconciliation behavior, storage/rollback behavior, session cancellation, local media approval/update/removal lifecycle, and non-obvious failure paths in `flex/utils/session-model.ts`, `flex/utils/session-storage.ts`, `flex/utils/session-demo-users.ts`, `flex/utils/session-validation.ts`, `flex/utils/session-operation-timeout.ts`, `flex/utils/session-service.ts`, `flex/utils/session-deletion-service.ts`, `flex/utils/session-seed.ts`, `flex/utils/session-notes.ts`, `flex/utils/session-media.ts`, `flex/utils/content-screening.ts`, `flex/components/SessionCalendar.tsx`, `flex/components/SessionRequestForm.tsx`, `flex/components/SessionDetails.tsx`, `flex/components/SessionNotes.tsx`, `flex/components/SessionMedia.tsx`, `flex/app/(tabs)/calendar.tsx`, and `flex/app/utils/authContext.tsx`.
- [x] T022 Update `specs/001-training-session-scheduling/quickstart.md` to match the implemented demo startup, requests from both roles, duration, overlapping sessions, 24-hour request expiration, two-minute timeouts, time-zone-change behavior, participant access, retention, media limits/approval and reapproval after updates, text screening, cancellation, and one-device workflows; include a walkthrough that changes the device time zone and confirms existing sessions display at the corresponding new local times without changing their scheduled instants.
- [ ] T023 Perform and document the manual existing Google/Apple login and logout regression walkthrough, mock provider-flow rejection, and mock-demo logout behavior in `specs/001-training-session-scheduling/quickstart.md`.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 installs and configures media dependencies; no story implementation starts before the SDK/API target is confirmed.
- **Foundational (Phase 2)**: T002 precedes T003–T006. T003 depends on T001 and T002 and is not in the parallel group. T004 and T006 can proceed in parallel after T002; T005 follows T004. This phase blocks all stories.
- **User stories**: US1, US2, and US3 follow the foundation. US2 final integration depends on US1 session details. US3 display integration depends on US1 calendar and request components.
- **Polish (Phase 6)**: T021 follows the code it documents; T022 follows feature behavior; T023 follows auth changes and T022.

### User Story Dependencies

- **US1 (P1)**: Depends on shared models, persistence, demo identity, and validation. This is the MVP.
- **US2 (P2)**: Screening, note, and media services can proceed after the foundation; final details integration depends on US1's `SessionDetails`.
- **US3 (P3)**: Seed generation can proceed after the foundation; calendar/participant display depends on US1's UI.

### Parallel Opportunities

- T003 follows T001 and T002. After T002, T004 and T006 touch distinct files and can proceed in parallel; T005 follows T004.
- In US1, T007, T008, and T009 can proceed in parallel; T010 and T011 follow their services; T012 integrates the story.
- In US2, T013 follows the foundation; T014 and T015 use separate files and can proceed in parallel after T013; T016 and T017 follow their services; T018 integrates with session details.
- In US3, T019 can proceed while US1 UI work is underway after the foundation; T020 follows the required calendar/request UI.

## Parallel Example: User Story 1

```text
After T002–T006 are complete:
Task: T007 - Implement session request, response, and overlap operations in flex/utils/session-service.ts
Task: T008 - Implement unanimous deletion approval in flex/utils/session-deletion-service.ts
Task: T009 - Create the calendar states in flex/components/SessionCalendar.tsx

After T007 and T008 are complete:
Task: T010 - Create request and response controls in flex/components/SessionRequestForm.tsx
Task: T011 - Create session details and cancellation controls in flex/components/SessionDetails.tsx
```

## Parallel Example: User Story 2

```text
After T013 is complete:
Task: T014 - Implement participant notes in flex/utils/session-notes.ts
Task: T015 - Implement media storage and validation in flex/utils/session-media.ts

After T014 and T015 are complete:
Task: T016 - Create the notes interface in flex/components/SessionNotes.tsx
Task: T017 - Create the media interface in flex/components/SessionMedia.tsx
```

## Parallel Example: User Story 3

```text
After foundational tasks are complete:
Task: T019 - Seed sample users' sessions in flex/utils/session-seed.ts

After T019 and the US1 calendar/request UI are complete:
Task: T020 - Connect seeded data and user labels to the calendar/session UI
```

## Implementation Strategy

### MVP First (User Story 1)

1. Complete setup and foundational tasks.
2. Implement US1 and pause at its checkpoint to validate request, response, calendar, and unanimous cancellation behavior on one device.
3. Add participant notes and media in US2.
4. Add the sample dataset and demo walkthrough in US3.

### Incremental Delivery

1. Deliver session requests, acceptance/decline, calendar visibility, and cancellation approval.
2. Add participant notes and media with authorization and content/size checks.
3. Add the initial users and sample sessions, then complete the login regression walkthrough.

## Notes

- Every task uses the required checkbox, sequential task ID, optional parallel marker, story label where applicable, and file path.
- No automated test-writing tasks are included; acceptance criteria and manual regression walkthroughs are documented in each story/quickstart.
- Data-model field citations are canonical; implementation tasks must follow `data-model.md` rather than restating or changing its constraints.

## Phase 7: Convergence

- [ ] T024 Perform and record the existing Google and Apple login/logout regression walkthrough, mock-provider rejection, and mock-demo logout behavior in `specs/001-training-session-scheduling/quickstart.md`; record observed outcomes and any failures rather than only listing steps. This closes the Constitution I MUST coverage gap for the authentication changes (missing).
- [x] T025 Check stored note text with the configured screening rules before returning it for display in `flex/utils/session-notes.ts`; define a clear safe outcome for previously stored notes that fail screening, following FR-014 and SC-004 (partial).
- [x] T026 Verify selected media bytes match JPEG or MP4 content before saving, rather than relying only on picker MIME metadata or filename extensions, in `flex/utils/session-media.ts` and `flex/utils/session-validation.ts`, following FR-009 and T015 (partial).
- [x] T027 Make failed media-write cleanup reliable in `flex/utils/session-media.ts` and `flex/utils/session-storage.ts`; do not silently swallow failed removal of staging or unreferenced files, and provide a retry or recovery path before reporting that no media was saved, following FR-015 and T015 (partial).
- [x] T028 Preserve retryable cleanup records for local media files that fail deletion after retention metadata is removed in `flex/utils/session-storage.ts`; ensure a later cleanup can remove those files without restoring expired session content, following FR-023 and T003 (partial).
- [x] T029 Update the initial demo experience and seed/UI presentation in `flex/utils/session-seed.ts`, `flex/components/SessionCalendar.tsx`, and the relevant account display UI so all three initial account labels and both sample events are discoverable in the configured launch, while nonparticipants still cannot read session details or content, following SC-002 and US3 acceptance scenarios 1–2 (partial).
- [x] T030 Remove or restrict the unused exported `readSessionSnapshot` helper in `flex/utils/session-service.ts` so session database reads remain participant-scoped; document the intended internal read boundary, following FR-007 and SC-004 (unrequested).

## Phase 8: Convergence

- [ ] T031 **CRITICAL** Run and record T023/T024's Google and Apple login/logout regression walkthrough, mock-provider rejection, and mock-demo logout behavior on a provisioned emulator/device with working provider sign-in; record the observed outcomes in `specs/001-training-session-scheduling/quickstart.md`, following Constitution I and FR-019 (missing).

## Phase 9: Convergence

- [ ] T032 **CRITICAL** Provision an Android emulator/device with `adb` and working Google/Apple provider sign-in access, then execute T031 and record actual outcomes; the current workspace has none of these runtime prerequisites, following Constitution I and FR-019 (missing).

## Phase 10: Convergence

- [ ] T033 **CRITICAL** Make the provisioned device reachable from the implementation workspace by configuring WSL interop for the installed Windows Android platform-tools or providing a working Linux `adb` connection, then complete T031 and record the provider regression outcomes; the current Windows `adb.exe` launch fails with a WSL interop socket error, following Constitution I and FR-019 (missing).
