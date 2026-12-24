# Research: Training Session Scheduling

## Stack and application boundaries

- **Decision**: Use the existing Expo/TypeScript mobile app and extend its Expo Router calendar tab.
- **Rationale**: NFS-01 explicitly requires Expo/TypeScript for Android 17.0 minimum. The repository already contains Expo SDK 54, TypeScript 5.9, an Expo Router calendar tab, auth routes, and reusable React components.
- **Alternatives considered**: A separate web or server project was rejected because it conflicts with the monolithic constitution and is unnecessary for the first phase's local data scope.

## Android platform interpretation

- **Decision**: Interpret NFS-01's “support the Android 17.0 platform at a minimum” as support for devices running Android 17 or later, not as a requirement to compile or target Android API 37.
- **Rationale**: Android 17 is API level 37. The repository uses Expo SDK 54, whose documented Android compile and target API levels are 36. Expo documents support for Android 7 and later, so Android 17 devices are within the runtime support range. API 37 compilation would require a compatible Expo SDK/build toolchain upgrade and is not stated explicitly in NFS-01.
- **Alternatives considered**: Treating NFS-01 as a compile/target API 37 requirement would require changing the existing Expo SDK and native build stack, which the user did not request.
- **References**: [Expo SDK 54 reference](https://docs.expo.dev/versions/v54.0.0/), [Expo platform support FAQ](https://docs.expo.dev/faq/), [Android API levels](https://developer.android.com/guide/topics/manifest/uses-sdk-element).

## User and login handling

- **Decision**: Preserve the current Google/Apple login flow. Keep the named account as trainer and provide two mock trainee profiles for the demo flow. A mock trainee is selected as the signed-in user before starting that demo run; do not add an in-app account switcher.
- **Rationale**: Existing login behavior is constitutionally protected. The feature spec assigns fixed roles, and the broader requirements state mock accounts are only used in demo flow and are set as the signed-in user before app startup. Separate demo runs on the same device allow both participant roles to be represented without cross-device access.
- **Alternatives considered**: Replacing provider authentication with local account selection or adding an in-app account switcher was rejected because each changes the existing login experience or exceeds the stated demo flow.

## Session and calendar data

- **Decision**: Persist small, versioned JSON records locally. Seed two booked demonstration sessions. Store timestamps as UTC instants and display them in the device's local timezone.
- **Rationale**: This satisfies the feature's local-first scope and avoids timezone ambiguity when creating or showing sessions. UTC persistence follows the NFS date/time requirements; locale display follows the feature's calendar behavior.
- **Alternatives considered**: Storing only local wall-clock text was rejected because device timezone changes can shift or ambiguously reinterpret session times.

## Session workflow

- **Decision**: Model pending, booked, and declined states. The trainer requests; the assigned trainee accepts or declines; only accepted sessions count as booked. Reject an accepted time that conflicts with a booked session for either participant.
- **Rationale**: This reflects the accepted clarifications and supports a clear, testable calendar state.
- **Alternatives considered**: Immediate booking was rejected by the clarification. Cancellation and rescheduling are excluded in this phase.

## Local notes and media

- **Decision**: Store participant-specific notes and media metadata in local structured records, with media bytes in app-private local files on one device. Validate supported media type and configured size limits before saving. Show a session's content only in a signed-in participant's view.
- **Rationale**: Media bytes do not belong in small key-value records. App-private files persist locally on the single authorized device. Participant-specific notes match the feature spec, and participant filtering preserves access boundaries when the demo is launched as different users on that same device.
- **Alternatives considered**: Remote object storage and cross-device sync were rejected for this first phase because the feature spec explicitly excludes remote synchronization. Database storage is unnecessary for a local-only monolith.

## Security and content validation

- **Decision**: Validate inputs and authorization at the app's trust boundaries; escape rendered text, constrain file types and sizes, and avoid dynamic SQL. Apply the product's offensive-content rules before content is accepted.
- **Rationale**: The constitution requires validation for cyber attacks and offensive content. This phase has no SQL database, so injection defenses are enforced by not constructing SQL and by validating any future data boundary.
- **Alternatives considered**: Treating local-only storage as trusted was rejected because user-generated notes and selected files remain untrusted input.

## Scope conflicts and implementation notes

- The wider `.sdd/requirements.md` includes event change approval, retention behavior, specific note/media limits, and a signed-in-user data restriction. This plan follows the active feature spec and the single-device clarification. Where wider requirements disagree (for example event cancellation/rescheduling or signed-in-user-only access versus participant-shared content), the feature spec governs this plan; reconcile the SDD before implementation if it is intended to govern this feature too.
- The feature spec's Key Entities summary still mentions a cancelled state even though FR-004 lists only pending, booked, and declined, and the Assumptions explicitly prohibit cancelling booked sessions. The plan follows FR-004 and the explicit no-cancellation assumption.
- The exact offensive-content policy is not defined in the repository. Planning can preserve a validation boundary, but product policy and false-positive behavior need definition before a production-grade moderation implementation.
- If the product owner intended Android API 37 compilation or `targetSdkVersion` 37 instead of runtime support on Android 17 devices, revise the Expo SDK/build-toolchain choice before implementation.
