# Implementation Plan: Training Session Scheduling

**Branch**: `001-training-session-scheduling` | **Date**: 2026-12-24 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/001-training-session-scheduling/spec.md`; stack constraint from `.sdd/requirements.md` NFS-01.

## Summary

Add trainer- or trainee-initiated session requests, acceptance and decline, unanimous cancellation approval, per-participant cancelled-event removal, calendar
visibility, and participant-owned session notes and media to the existing Flex mobile app.
Use the existing Expo and TypeScript application, preserve its Google/Apple login and logout
flows, and keep this phase's session data on one device. A demo launch starts with its
configured mock user already signed in; mock users cannot authenticate through Google or
Apple. Logging out clears the demo identity and returns to the existing provider sign-in
prompt. Both participants can access their shared session content through separate demo runs
on that device. The initial dataset has `wondertwinone1@gmail.com` as trainer, two mock
trainees, and two booked sample sessions.

## Technical Context

**Language/Version**: TypeScript 5.9; Expo / React Native application already uses React 19 and React Native 0.81.

**Primary Dependencies**: Existing Expo SDK 54, Expo Router 6, React Native, AsyncStorage 2.2, and current authentication components and routes. Add SDK 54-compatible `expo-file-system`, `expo-image-picker`, and `expo-video` packages for local file persistence, image/video selection, and video viewing; use existing `expo-image` for image viewing.

**Storage**: AsyncStorage for small versioned structured local records; app-private local files for media content. Keep a previous record version until the upgraded record validates; restore it on migration failure. No database migration or remote synchronization is planned in this phase.

**Testing**: Existing Expo lint workflow and project-supported unit/component or device-level validation. No additional test framework is assumed; preserve login behavior during feature validation.

**Target Platform**: Android emulator using Expo SDK 54 with Android API 36 compile and target settings, as specified by the phase-specific NFS-01.

**Project Type**: Monolithic Expo mobile app with Expo Router routes and existing in-app API routes.

**Performance Goals**: No general performance targets are specified. Session creation and calendar display use the explicit two-minute timeout specified in FR-021.

**Constraints**: Preserve existing Google and Apple login and logout functionality, with regression coverage for both providers. Use existing React component conventions. Validate all user input and use safe query mechanisms where any database access applies; no SQL database is planned. Check notes for swearing and derogatory terms. Require every session participant to approve uploaded media after reviewing it for nudity, violence, and group-offensive symbolism; the uploader's submission counts as that participant's approval, and media remains pending until the other participant approves. Session data is local to one device and available to assigned participants, following the feature spec's phase-specific override of the SDD's signed-in-user restriction. Keep calendar and login behavior online-only as required by SDD NFS-03; local record persistence does not add an offline calendar mode. Apply a two-minute code-level timeout to session creation and calendar display; report timeout without claiming success and reconcile timed-out creation before retry to avoid duplicates. Preserve SDD FS-06's 12-month retention window, FS-10's 500-ASCII-character participant note limit, and FS-20's author-only note/media edit and deletion rule. A cancelled event remains visible to each participant until that participant removes it from their own calendar; this does not delete the session or affect the other participant's calendar. Mock accounts are available only through demo launches, are set as the signed-in user before app startup, and cannot authenticate through a provider flow. Logging out of a mock demo clears that identity and returns to the Google/Apple sign-in prompt. A booked session is cancelled only after all participants approve a deletion request; rescheduling is out of scope. Media limits are 25 MB aggregate JPEGs and 100 MB aggregate MP4s per session.

**Scale/Scope**: Three initial users, two seeded booked sessions, participant-created requests, two participants per session, participant-specific notes, and supported image/video media in local storage.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Plan check | Result |
|---|---|---|
| Preserve existing login functionality | Keep Google/Apple login and logout available; isolate mock identity initialization to demo launches; require regression coverage for both provider flows. | PASS |
| Follow established React structure | Extend the current Expo Router tabs and existing component conventions under `flex/app` and `flex/components`. | PASS |
| Document code | Document public interfaces, data rules, and non-obvious validation and storage behavior. | PASS |
| Use a monolithic architecture | Implement as features within the existing Expo app; no separately deployed service is introduced. | PASS |
| Validate and secure user input | Validate session fields, notes, roles, participant access, and actual media type/size at app boundaries. Screen text for swearing and derogatory terms; use unanimous participant approval to check visual media for nudity, violence, and group-offensive symbolism before it becomes session content. There is no SQL database in this local-first design. | PASS WITH DESIGN RISK: the text screening source and coverage need documentation |
| Migration rollback | No database migration is planned. Local record schema upgrades retain the previous record and restore it if the new version fails validation; media files are left untouched on rollback. | PASS |

## Project Structure

### Documentation (this feature)

```text
specs/001-training-session-scheduling/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/                 # No new public service contract for local-only phase
└── tasks.md                   # Created by $speckit-tasks
```

### Source Code (repository root)

```text
flex/
├── app/
│   ├── (tabs)/calendar.tsx    # Existing calendar tab; extend for month and session flows
│   ├── (tabs)/_layout.tsx     # Existing tab navigation
│   └── utils/authContext.tsx  # Existing provider auth; isolate mock-demo initialization/logout
├── components/                # Existing component structure; add reusable session UI here
├── utils/                     # Existing utilities; add session validation/storage helpers here
└── package.json
```

**Structure Decision**: Extend the current monolithic Expo Router app in `flex/`. Replace the
calendar screen's current device-calendar demo with the app-owned session calendar; retain
Expo Calendar only if a later clarified feature needs OS calendar integration. Keep reusable
session views in the existing `components/` tree and local domain/persistence helpers in
`flex/utils/`. Keep authentication changes isolated to the existing `app/utils/authContext.tsx`
and document the demo identity path and provider-flow protections there.

**Device and demo identity boundary**: Persist session data only in the single device's local
app storage. Restrict session access to assigned participants, in accordance with this phase's
override of the SDD signed-in-user-only rule. Validate trainer and trainee scenarios in
separate demo launches on the same device; do not add cross-device synchronization. A mock
identity is supplied before app startup only for a demo; provider sign-in must never resolve
to a mock identity. Demo logout clears the mock identity and presents the existing
Google/Apple sign-in screen.

## Complexity Tracking

No constitution violations or additional deployed projects are proposed.
