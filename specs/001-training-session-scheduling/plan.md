# Implementation Plan: Training Session Scheduling

**Branch**: `001-training-session-scheduling` | **Date**: 2026-12-24 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/001-training-session-scheduling/spec.md`; stack constraint from `.sdd/requirements.md` NFS-01.

## Summary

Add session requests, acceptance and decline, calendar visibility, and participant-owned
session notes and media to the existing Flex mobile app. Use the existing Expo and TypeScript
application, preserve its login flows, and keep this phase's session data on one device. Both
participants can access their shared session content when signed in on that device; the mock
trainee is selected through the requirements' demo-launch flow, not an in-app account switch.
The initial dataset has `wondertwinone1@gmail.com` as trainer, two mock trainees, and two
booked sample sessions.

## Technical Context

**Language/Version**: TypeScript 5.9; Expo / React Native application already uses React 19 and React Native 0.81.

**Primary Dependencies**: Existing Expo SDK 54, Expo Router 6, React Native, AsyncStorage 2.2, and current authentication components and routes. Add a compatible Expo local file storage dependency only if the existing app does not already provide one for media files.

**Storage**: AsyncStorage for small structured local records; app-private local files for media content and metadata references. No remote synchronization or access from another device in this phase.

**Testing**: Existing Expo lint workflow and project-supported unit/component or device-level validation. No additional test framework is assumed; preserve login behavior during feature validation.

**Target Platform**: Android 17.0 or later device OS (API 37+), interpreting NFS-01 in `.sdd/requirements.md` as minimum runtime OS support. Expo SDK 54 currently compiles and targets API 36; the implementation does not require API 37 compilation unless NFS-01 is intended to specify compile/target API instead.

**Project Type**: Monolithic Expo mobile app with Expo Router routes and existing in-app API routes.

**Performance Goals**: Calendar month and session details should render without a noticeable wait for the three-user, two-seed-event first-phase dataset. Media must be rejected before storage when configured per-session limits would be exceeded.

**Constraints**: Preserve existing Google and Apple login functionality. Use existing React component conventions. Validate all user input, use safe query mechanisms where any database access applies, and apply the product's offensive-content rules to participant content. Session data is accessible from one device only. Mock accounts are used only in a demo flow and are set as the signed-in user before app startup. Booked sessions cannot be cancelled or rescheduled.

**Scale/Scope**: Three initial users, two seeded booked sessions, participant-created requests, two participants per session, participant-specific notes, and supported image/video media in local storage.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Plan check | Result |
|---|---|---|
| Preserve existing login functionality | Keep authentication routes and provider flows intact; reuse authenticated identity and validate them in regression walkthroughs. | PASS |
| Follow established React structure | Extend the current Expo Router tabs and existing component conventions under `flex/app` and `flex/components`. | PASS |
| Document code | Document public interfaces, data rules, and non-obvious validation and storage behavior. | PASS |
| Use a monolithic architecture | Implement as features within the existing Expo app; no separately deployed service is introduced. | PASS |
| Validate and secure user input | Validate session fields, notes, roles, participant access, and media type/size at app boundaries. There is no SQL database in this local-first design. | PASS |
| Migration rollback | No database migration is planned. Local data changes need a safe versioned-record fallback and must not discard user content on upgrade. | PASS |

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
│   └── utils/authContext.tsx  # Existing authenticated identity; do not change login semantics
├── components/                # Existing component structure; add reusable session UI here
├── utils/                     # Existing utilities; add session validation/storage helpers here
└── package.json
```

**Structure Decision**: Extend the current monolithic Expo Router app in `flex/`. Keep the
calendar as the entry point and place reusable session views in the existing `components/`
tree. Keep local domain and persistence helpers alongside the existing `flex/utils/` structure
unless current module conventions indicate a better established location.

**Device and demo identity boundary**: Persist session data only in the single device's local
app storage. Restrict each account's session view to records in which that account is a
participant. Validate trainer and trainee scenarios in separate demo launches on the same
device, following the existing requirements for mock accounts; do not add an in-app account
switcher or cross-device synchronization.

## Complexity Tracking

No constitution violations or additional deployed projects are proposed.
