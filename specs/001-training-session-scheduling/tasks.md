# Tasks: Training Session Scheduling

**Input**: Design documents from `specs/001-training-session-scheduling/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `quickstart.md`

**Tests**: No test-writing tasks are included because tests were not explicitly requested.

**Organization**: Tasks are grouped by user story. Story phases include independent acceptance
criteria; implementation can be paused after each checkpoint.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel with other tasks in the same phase because it uses different files and has no unfinished dependencies.
- **[Story]**: User story label (`US1`, `US2`, `US3`); setup, foundational, and polish tasks have no story label.
- Every task names the files it creates or changes.

## Phase 1: Setup

**Purpose**: Add the Expo-compatible local media file capability required by the feature.

- [ ] T001 Add the Expo SDK 54-compatible `expo-file-system` dependency in `flex/package.json` and update `flex/package-lock.json` using Expo's package installer.

---

## Phase 2: Foundational

**Purpose**: Establish shared local data, identity, and validation foundations required by all user stories.

- [ ] T002 Define TypeScript types and record-version constants for User, TrainingSession, SessionNote, and SessionMedia in `flex/utils/session-model.ts`, following each field definition in `data-model.md` (`User.id`, `User.email`, `User.displayName`, `User.role`, `User.isMock`; `TrainingSession.id`, `TrainingSession.trainerId`, `TrainingSession.traineeId`, `TrainingSession.startAtUtc`, `TrainingSession.endAtUtc`, `TrainingSession.status`, `TrainingSession.createdAtUtc`, `TrainingSession.updatedAtUtc`, `TrainingSession.isSample`; `SessionNote.id`, `SessionNote.sessionId`, `SessionNote.authorId`, `SessionNote.text`, `SessionNote.createdAtUtc`, `SessionNote.updatedAtUtc`; `SessionMedia.id`, `SessionMedia.sessionId`, `SessionMedia.authorId`, `SessionMedia.kind`, `SessionMedia.localUri`, `SessionMedia.sizeBytes`, `SessionMedia.createdAtUtc`).
- [ ] T003 [P] Implement versioned single-device persistence and app-private media-file helpers in `flex/utils/session-storage.ts`, including safe handling of missing, unreadable, and outdated records without silently deleting user content.
- [ ] T004 [P] Define the three initial user records in `flex/utils/session-demo-users.ts`, including the named trainer and two clearly labeled mock trainees, following `data-model.md` (`User.id`, `User.email`, `User.displayName`, `User.role`, `User.isMock`).
- [ ] T005 Add demo-launch identity initialization in `flex/app/utils/authContext.tsx` and `flex/utils/session-demo-users.ts` so a mock trainee can be the signed-in user before a demo run starts, while existing Google/Apple login and production session restoration remain unchanged.
- [ ] T006 [P] Implement shared session field and participant authorization validation in `flex/utils/session-validation.ts`, including required identity checks and valid future start/end instants; follow `data-model.md` (`User.role`, `TrainingSession.trainerId`, `TrainingSession.traineeId`, `TrainingSession.startAtUtc`, `TrainingSession.endAtUtc`).

**Checkpoint**: Local records, participant identities, demo startup identity, and common validation are available without changing existing login behavior.

---

## Phase 3: User Story 1 - Schedule and view training sessions (Priority: P1) 🎯 MVP

**Goal**: Trainers request sessions; trainees accept or decline; participants see pending and booked sessions on the calendar.

**Independent Test**: On one device, start the trainer demo, request a valid session, then start a demo run as the invited trainee before app startup and accept it. Confirm it becomes booked for both participants. Decline another request and attempt an overlapping acceptance; neither may become booked.

### Implementation for User Story 1

- [ ] T007 [P] [US1] Implement local session request, accept, decline, and overlap-conflict operations in `flex/utils/session-service.ts`, following `data-model.md` (`TrainingSession.id`, `TrainingSession.trainerId`, `TrainingSession.traineeId`, `TrainingSession.startAtUtc`, `TrainingSession.endAtUtc`, `TrainingSession.status`, `TrainingSession.createdAtUtc`, `TrainingSession.updatedAtUtc`, `TrainingSession.isSample`).
- [ ] T008 [P] [US1] Create the month calendar and pending/booked visual states in `flex/components/SessionCalendar.tsx`, using session records and device-local display times.
- [ ] T009 [US1] Create the trainer request form and trainee accept/decline controls in `flex/components/SessionRequestForm.tsx`, connecting all changes to `session-service.ts` and `session-validation.ts`.
- [ ] T010 [US1] Create participant-visible session details in `flex/components/SessionDetails.tsx`, showing the other participant, date/time, and pending, booked, or declined state.
- [ ] T011 [US1] Connect calendar loading, session requests, response actions, and details in the existing `flex/app/(tabs)/calendar.tsx` without changing the existing tab layout or login routes.

**Checkpoint**: A session request can be made and accepted or declined on the same device, booked conflicts are rejected, and participants can view calendar details.

---

## Phase 4: User Story 2 - Share session notes and media (Priority: P2)

**Goal**: Each session participant can add notes and supported media that the other participant can view on the same device.

**Independent Test**: In separate trainer and trainee demo runs on one device, add a note and supported image/video to the same session. Confirm the other participant can view them; confirm an unrelated account cannot access the session content and invalid or disallowed input is rejected.

### Implementation for User Story 2

- [ ] T012 [US2] Define first-phase blocked-content categories, validation boundaries, and rejection outcomes for swearing, nudity, other inappropriate content, and cyberattack input in `.sdd/requirements.md` before implementing participant content validation.
- [ ] T013 [P] [US2] Implement participant note creation and listing in `flex/utils/session-notes.ts`, validating author/session membership and the approved content policy; follow `data-model.md` (`SessionNote.id`, `SessionNote.sessionId`, `SessionNote.authorId`, `SessionNote.text`, `SessionNote.createdAtUtc`, `SessionNote.updatedAtUtc`).
- [ ] T014 [US2] Create the participant notes view in `flex/components/SessionNotes.tsx`, showing note authors and saved notes to session participants and connecting it to `session-notes.ts`.
- [ ] T015 [P] [US2] Implement local media selection, approved content-policy checks, supported-type and combined-size checks, app-private file persistence, and participant authorization in `flex/utils/session-media.ts`; follow `data-model.md` (`SessionMedia.id`, `SessionMedia.sessionId`, `SessionMedia.authorId`, `SessionMedia.kind`, `SessionMedia.localUri`, `SessionMedia.sizeBytes`, `SessionMedia.createdAtUtc`).
- [ ] T016 [P] [US2] Create the session media view and attachment affordance in `flex/components/SessionMedia.tsx`, including clear rejection and local-storage failure messages.
- [ ] T017 [US2] Integrate `SessionNotes.tsx` and `SessionMedia.tsx` into `flex/components/SessionDetails.tsx`, restricting the content view to signed-in participants.

**Checkpoint**: Participants can save and view their session's notes and media on the one device, with unauthorized, invalid, unsupported, or over-limit content rejected.

---

## Phase 5: User Story 3 - Explore the initial sample experience (Priority: P3)

**Goal**: The first-phase experience includes three initial user profiles and two booked sample calendar events.

**Independent Test**: On the single device, confirm the named trainer and both mock trainees are available in the demo/session flow and exactly two seeded booked sample events appear with their participants and date/time.

### Implementation for User Story 3

- [ ] T018 [P] [US3] Add idempotent seeding for two booked, non-overlapping sample sessions in `flex/utils/session-seed.ts`, using the initial users from `session-demo-users.ts` and following `data-model.md` (`TrainingSession.id`, `TrainingSession.trainerId`, `TrainingSession.traineeId`, `TrainingSession.startAtUtc`, `TrainingSession.endAtUtc`, `TrainingSession.status`, `TrainingSession.createdAtUtc`, `TrainingSession.updatedAtUtc`, `TrainingSession.isSample`).
- [ ] T019 [US3] Load the sample sessions and expose the named trainer and mock trainee labels in the initial calendar and participant selection through `flex/app/(tabs)/calendar.tsx`, `flex/components/SessionCalendar.tsx`, and `flex/components/SessionRequestForm.tsx`.

**Checkpoint**: The initial local data has the three specified users and exactly two visible booked sample events without creating duplicates on app restart.

---

## Phase 6: Polish and Cross-Cutting Concerns

**Purpose**: Complete documentation and preserve project conventions across the feature.

- [ ] T020 Document public types, local persistence behavior, demo identity boundaries, validation rules, and non-obvious failure handling in `flex/utils/session-model.ts`, `flex/utils/session-storage.ts`, `flex/utils/session-demo-users.ts`, `flex/utils/session-validation.ts`, `flex/utils/session-service.ts`, `flex/utils/session-notes.ts`, `flex/utils/session-media.ts`, `flex/components/SessionCalendar.tsx`, `flex/components/SessionRequestForm.tsx`, `flex/components/SessionDetails.tsx`, `flex/components/SessionNotes.tsx`, `flex/components/SessionMedia.tsx`, and `flex/app/(tabs)/calendar.tsx`.
- [ ] T021 Update `specs/001-training-session-scheduling/quickstart.md` with the implemented demo-launch identity setup and one-device media validation steps.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 adds the media file dependency.
- **Foundational (Phase 2)**: T002 follows setup. T003 depends on T001 and T002; T004 and T006 depend on T002; T005 depends on T004. User story work begins after T002–T006.
- **User Stories**: US1, US2, and US3 depend on the foundation. US2 UI integration depends on the US1 session details component. US3 calendar integration depends on the US1 calendar and request components.
- **Polish (Phase 6)**: T020 and T021 follow the implementation tasks they document.

### User Story Dependencies

- **US1 (P1)**: Depends on the foundational model, storage, demo identity, and validation. This is the MVP.
- **US2 (P2)**: Note/media services can proceed after the foundation and content-policy task; final integration depends on US1's session details component.
- **US3 (P3)**: Sample-event seeding can proceed after the foundation; displaying the seeded data depends on US1's calendar and participant selection components.

### Parallel Opportunities

- After T002 (and T001 for T003), T003, T004, and T006 touch separate files and can proceed in parallel; T005 follows T004.
- In US1, T007 and T008 touch separate files and can proceed in parallel. T009 and T010 can proceed in parallel after T007; T011 integrates them.
- In US2, T013 and T015 use separate files after T012 and can proceed in parallel; T014 follows T013 and T016 follows T015. T017 integrates the notes and media views.
- In US3, T018 can proceed while US1 UI work is underway after foundational tasks; T019 follows T018 and requires the US1 integrations.

## Parallel Example: User Story 1

```text
After T002–T006 are complete:
Task: T007 - Implement session request state and conflict operations in flex/utils/session-service.ts
Task: T008 - Create the calendar view in flex/components/SessionCalendar.tsx

After T007 is complete:
Task: T009 - Create request/response controls in flex/components/SessionRequestForm.tsx
Task: T010 - Create session details in flex/components/SessionDetails.tsx
```

## Implementation Strategy

### MVP First (User Story 1)

1. Complete setup and foundational tasks.
2. Implement US1 and pause at its checkpoint to validate the complete request, response, and calendar journey on one device.
3. Add participant notes and media in US2.
4. Add the two sample booked events and initial profile presentation in US3.

### Incremental Delivery

1. Deliver session request and acceptance with existing authentication preserved.
2. Add participant notes and media storage.
3. Add the initial demonstration dataset and finalize one-device demo walkthrough documentation.

## Notes

- Every task follows `- [ ] T### [P?] [US#?] Description with file path`.
- No test-writing tasks are included; independent acceptance criteria are stated per story.
- The current feature spec's Key Entities section still names a cancelled state despite FR-004 and the explicit no-cancellation assumption; implementation follows the pending/booked/declined states in FR-004.
- Broader SDD requirements that conflict with this feature's participant-sharing or no-cancellation scope are noted in `research.md` and need reconciliation if they are meant to govern this feature.
