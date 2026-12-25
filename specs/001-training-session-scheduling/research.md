# Research: Training Session Scheduling

## Stack and application boundaries

- **Decision**: Use the existing Expo/TypeScript mobile app and extend its Expo Router calendar tab.
- **Rationale**: The phase-specific NFS-01 requires Expo/TypeScript on an Android emulator with API 36 compile and target settings. The repository already contains Expo SDK 54, TypeScript 5.9, an Expo Router calendar tab, auth routes, and reusable React components.
- **Alternatives considered**: A separate web or server project was rejected because it conflicts with the monolithic constitution and is unnecessary for the first phase's local data scope.

## Android platform target

- **Decision**: Use Expo SDK 54 with Android API 36 compile and target settings for this phase's emulator.
- **Rationale**: This is the user's clarified phase-specific interpretation of NFS-01 and matches the existing Expo SDK 54 project.
- **Alternatives considered**: Android 17/API 37 is superseded for this phase.
- **References**: [Expo SDK 54 reference](https://docs.expo.dev/versions/v54.0.0/).

## User and login handling

- **Decision**: Preserve Google/Apple login and logout. Keep the named account as trainer and provide two mock trainee profiles only through demo launches. A configured mock trainee is already signed in before its demo app starts; mock users cannot authenticate through Google or Apple. Logging out clears the mock identity and returns to the existing provider sign-in prompt.
- **Rationale**: Existing login behavior is constitutionally protected. The feature spec assigns fixed roles and explicitly separates mock demo identities from provider authentication. Separate demo runs on the same device allow both participant roles to be represented without cross-device access or an in-app account switcher.
- **Alternatives considered**: Replacing provider authentication with local account selection, using a provider flow for mock users, or adding an in-app account switcher was rejected because each changes the existing login experience or violates the clarified demo boundary.

## Session and calendar data

- **Decision**: Persist small, versioned JSON records locally. Seed two booked demonstration sessions. Store timestamps as UTC instants and display them in the device's local timezone.
- **Rationale**: This satisfies the feature's local-first scope and avoids timezone ambiguity when creating or showing sessions. UTC persistence follows the NFS date/time requirements; locale display follows the feature's calendar behavior.
- **Alternatives considered**: Storing only local wall-clock text was rejected because device timezone changes can shift or ambiguously reinterpret session times.

## Session workflow

- **Decision**: Model pending, booked, declined, and cancelled states. Store start time and duration; derive end time. Either trainer or trainee can initiate a request; the other participant accepts or declines. A participant may request deletion of a booked session; it remains booked until all participants approve, then becomes a cancelled event visible to both participants. Each participant can independently remove that cancelled event from their own calendar without deleting shared session data. Reject an accepted time that conflicts with a booked session for either participant. Apply a two-minute code-level timeout to session creation and calendar display, and reconcile storage before retrying a timed-out creation.
- **Rationale**: This reflects the accepted clarifications and supports a clear, testable calendar state.
- **Alternatives considered**: Immediate booking was rejected by the clarification. Rescheduling is out of scope. The feature's unanimous deletion approval rule overrides the wider SDD event-change approval workflow for this phase.

## Local notes and media

- **Decision**: Store participant-specific notes and media metadata in versioned local structured records, with media bytes in app-private local files on one device. Use SDK 54-compatible `expo-image-picker` for selection and `expo-file-system` for durable file copies and size checks; use existing `expo-image` for image display and `expo-video` for playback. Accept JPEG images up to 25 MB combined per session and MP4 videos up to 100 MB combined per session. Validate actual media type and size before staging; the uploader's submission counts as their approval and every other session participant must approve before media becomes session content. Remove a copied file if its metadata write fails. Authorize access by session participation, not by a signed-in-user-only data restriction.
- **Rationale**: Media bytes do not belong in small key-value records. App-private files persist locally on the single authorized device. The project already has AsyncStorage 2.2 and `expo-image`, but no media selection, durable media-file, or video playback dependencies. Expo's picker may return original assets, so picker filtering alone cannot enforce JPEG-only acceptance.
- **Alternatives considered**: Remote object storage and cross-device sync are excluded for this phase. Database storage is unnecessary for a local-only monolith.
- **References**: [Expo ImagePicker](https://docs.expo.dev/versions/v54.0.0/sdk/imagepicker/), [Expo FileSystem](https://docs.expo.dev/versions/v54.0.0/sdk/filesystem/), [Expo Video](https://docs.expo.dev/versions/v54.0.0/sdk/video/).

## Security and content validation

- **Decision**: Validate inputs and participant authorization at app boundaries; escape rendered text, constrain actual file types and sizes, and avoid dynamic SQL. Check text for swearing and derogatory terms. Require unanimous participant approval before submitted images/videos become session content; participants review them for nudity, violence, and symbolism offensive to certain groups. Reporting is out of scope.
- **Rationale**: The constitution requires cyberattack and offensive-content checks. This phase has no SQL database, so SQL injection is prevented by not constructing SQL; validation and safe handling still apply to all input. Human review by every session participant is the specified visual-content gate. The repository has no approved derogatory-term list, so the implementation task must select and document a maintainable local text screening source and its coverage limits.
- **Alternatives considered**: Treating local-only storage as trusted is rejected. A visual classifier alone is not selected as the approval gate because the user requires every participant to approve media.

## Scope conflicts and implementation notes

- The feature specification explicitly overrides the SDD's event-change approval and signed-in-user data restriction for this phase. Preserve unrelated SDD rules unless separately clarified.
- Local record schema changes are not database migrations. Keep a prior record snapshot/key until the new version validates; if migration fails, restore the prior usable record and leave media files untouched. No SQL database or database migration is planned.
- Media limits are from SDD FS-16 and FS-17: JPEG images, 25 MB combined per session; MP4 video, 100 MB combined per session.
- The repository has no approved derogatory-term list. The text screening implementation must document its selected source and known coverage gaps. Visual media is checked by explicit participant approval before it becomes shared session content.
- Reporting is a future-iteration feature and is not included in this plan.
