# Feature Specification: Training Session Scheduling

**Feature Branch**: `001-training-session-scheduling`

**Created**: 2026-12-21

**Status**: Draft

**Input**: User description: "Develop Flex, a mobile app that can schedule training sessions between sports trainers and other users and display booked sessions on a calendar. Each session should store notes, images, and videos provided by the session's participants so communication between the trainer and trainee stays open and feedback can be shared within the application. 3 users (wondertwinone1@gmail.com and 2 mock users), 2 sample calendar events, local notes/photo/video storage for this first phase."

## Clarifications

### Session 2026-12-21

- Q: Should a new session become booked immediately, or should the other participant need to accept it first? → A: The other participant must accept a session request before it becomes booked.
- Q: Can any of the three users act as either trainer or trainee, or does each account have a fixed role? → A: Each account has a fixed role.
- Q: Which roles should the named account and two mock users have? → A: The named account is the trainer; both mock users are trainees.
- Q: After a session is booked, should either participant be able to cancel or reschedule it? → A: A participant may request deletion; the booked session becomes cancelled only after all participants approve. This clarification supersedes the earlier answer that disallowed cancellation.

### Session 2026-12-24

- Q: How should participants access session data stored locally? → A: Only one device can access the data; this constraint applies to early iterations.
- Q: How should mock-user demo launches and logout behave? → A: A demo launch starts with its configured mock user already signed in. Logging out returns to the Google/Apple sign-in prompt. Mock users cannot sign in through Google or Apple.
- Q: How is a session's end time determined? → A: Set a session duration; calculate the end time from its start time and duration.
- Q: Which media types and size limits apply? → A: Follow SDD FS-16 and FS-17: JPEG images up to 25 MB combined per session and MP4 videos up to 100 MB combined per session.
- Q: Which offensive content must be checked, and is reporting in scope? → A: Check text for swearing and derogatory terms, and photos/videos for symbolism offensive to certain groups, violence, and nudity. Reporting is for a future iteration.
- Q: Which data-access and event-change rules govern this phase? → A: This feature specification overrides the SDD's event-change approval and signed-in-user data restrictions for this phase.
- Q: What Android target applies to the emulator phase? → A: Use Expo SDK 54's Android API 36 compile and target settings; this phase-specific requirement supersedes Android 17 in NFS-01.
- Q: Which role can request a session? → A: Both trainers and trainees can request a session with an eligible user of the other role.
- Q: When is participant media accepted into a session? → A: The uploader's submission counts as their approval; media remains pending and unavailable in session content until every other participant approves it.
- Q: How should the two-minute session and calendar target work? → A: Session creation and calendar display must have a two-minute code-level timeout that ends loading with a clear outcome and prevents a late session creation from being duplicated on retry.
- Q: What must retention cleanup remove when a session leaves the 12-month window? → A: Delete the session record, all associated deletion-request, note, and media metadata, and its local media files.
- Q: How do participants remove a cancelled session from their calendars? → A: A cancelled session remains visible separately on each participant's calendar until that participant removes it from their own calendar through the cancelled event's details; removing it for one participant does not remove it for the other.
- Q: What happens when a pending session request expires, and when does it expire? → A: Store its deadline as 24 hours after creation. Before reading or changing a pending request, check the deadline; if it has passed, automatically decline the request and do not create a calendar event or apply the attempted change.
- Q: What should happen if saving local media fails partially or completely? → A: The save operation fails, a window informs the user that it failed, and no media data is saved.
- Q: How should existing sessions behave when the device time zone changes? → A: Keep each session at the same absolute scheduled time and display it in the device's new local time zone, so its displayed local time shifts earlier or later.
- Q: How should sessions that overlap in time be handled? → A: Sessions may overlap and appear on the calendar; sessions where one ends exactly when another starts do not overlap. The data model and T007 must allow both.
- Q: Who may update or remove session notes and media? → A: A participant may update or remove notes and media they created or uploaded. Removed content is no longer attached to the session or visible to other participants. Participants cannot update or remove another participant's content.
- Q: What happens to approval when a participant updates already-approved media? → A: Clear prior approvals and require all session participants to approve the updated media again before it is visible as session content.
- Q: Which unauthorized actions must SC-004 assess? → A: Block participants from modifying or deleting notes and media submitted by other participants, and block nonparticipants from reading sessions they do not participate in.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Schedule and view training sessions (Priority: P1)

As a trainer or trainee, I want to request a training session with an eligible user and see its status on a calendar, so both participants can keep track of training commitments.

**Why this priority**: Session scheduling and calendar visibility are the core value of Flex.

**Independent Test**: Sign in as a trainer and as a trainee in separate runs, create a session with an eligible user of the other role using a duration, and verify both users can find its details on the calendar. Confirm session creation and calendar display time out clearly after two minutes if incomplete. Request cancellation and verify the session becomes cancelled only after all participants approve.

**Acceptance Scenarios**:

1. **Given** an authenticated trainer or trainee and an available user of the other role, **When** either participant requests a session at a valid date and time, **Then** a pending request is saved and shown to both participants as pending.
2. **Given** a pending session request on the single device holding the app data, **When** the invited participant accepts it, **Then** the session becomes booked and appears as booked on that device.
3. **Given** a booked session, **When** either participant opens its calendar entry, **Then** the participant can see the session time and the other participant.
4. **Given** a participant with a booked session, **When** another session overlaps it or starts exactly when it ends, **Then** the other session can be requested and accepted, and both sessions appear on the calendar.
5. **Given** a booked session, **When** a participant requests its deletion and all participants approve, **Then** the session becomes cancelled and is no longer shown as booked.
6. **Given** a booked session with a deletion request, **When** any participant has not approved, **Then** the session remains booked.
7. **Given** session creation or calendar display is still in progress, **When** two minutes elapse, **Then** loading ends with a clear timeout outcome; before retrying a timed-out creation, the app reconciles local storage so a late completion is not duplicated.
8. **Given** a session cancelled by unanimous approval, **When** either participant opens their calendar, **Then** the cancelled event remains visible to that participant until they remove it from its details, and that removal does not hide it from the other participant.
9. **Given** a pending session request, **When** 24 hours pass after it was created without acceptance, **Then** it is automatically declined and no calendar event is created.
10. **Given** an existing session and a device time-zone change, **When** the calendar is displayed in the new time zone, **Then** the session remains at the same absolute scheduled time and its displayed local time shifts to match the new time zone.
11. **Given** a pending session request whose stored deadline has passed, **When** a participant attempts to read or change it, **Then** the request is automatically declined; a read returns it as declined, a write is not applied, and no calendar event is created.

---

### User Story 2 - Share session notes and media (Priority: P2)

As a session participant, I want to add notes, photos, and videos to a session, so I can communicate and share feedback with the other participant in Flex.

**Why this priority**: Session collaboration makes the scheduled session useful for ongoing trainer and trainee feedback.

**Independent Test**: Open a session as a participant, add a note and photo or video, then verify they remain available from that session to its participants.

**Acceptance Scenarios**:

1. **Given** a session participant, **When** they add a note to a session, **Then** the note is saved with its author and session.
2. **Given** a session participant, **When** they add a photo or video, **Then** the media is associated with that session and can be viewed by its participants.
3. **Given** a user who is not a participant, **When** they try to read a session, its details, notes, or media, **Then** the session and its content are not shown to them.
4. **Given** a participant submits invalid or disallowed content, **When** the content is checked, **Then** it is rejected with a clear explanation and is not saved.
5. **Given** a participant uploads a JPEG photo or MP4 video, **When** not every session participant has approved it, **Then** it remains pending and is not shown as session content; after the remaining participant approves, it becomes available to both participants.
6. **Given** a participant saves a photo or video, **When** writing any part of it to local storage fails, **Then** the save operation fails, a window tells the participant that saving failed, and no media data is saved.
7. **Given** a participant authored a note or uploaded media, **When** they update or remove it, **Then** the change applies to their own content and removed content is no longer attached to the session or visible to the other participant.
8. **Given** a participant tries to update or remove a note or media item created by the other participant, **When** the action is submitted, **Then** the action is denied and the content remains unchanged.
9. **Given** a participant updates media that was already approved, **When** the update is saved, **Then** the updated media remains pending and unavailable as session content until the other participant approves it again.

---

### User Story 3 - Explore the initial sample experience (Priority: P3)

As a user exploring the first phase, I want to use the provided three accounts and see two sample calendar events, so I can understand how Flex scheduling works.

**Why this priority**: Seeded users and events make the initial app experience demonstrable without requiring a populated account history.

**Independent Test**: Open the initial experience and verify that the named account and two mock users are available and that two sample events appear on the calendar.

**Acceptance Scenarios**:

1. **Given** the initial local app data, **When** a user views the available accounts, **Then** the account `wondertwinone1@gmail.com` is identified as the trainer and two clearly identified mock users are identified as trainees.
2. **Given** the initial local app data, **When** a user opens the calendar, **Then** two sample training events are visible with participant and date/time details.
3. **Given** a demo launch configured for a mock trainee, **When** the app starts, **Then** that mock trainee is already the signed-in user without using Google or Apple sign-in.
4. **Given** a signed-in mock trainee, **When** the user logs out, **Then** the app clears the demo identity and returns to the existing Google/Apple sign-in prompt.

---

### Edge Cases

- A session cannot be requested without a trainer, a trainee, and a valid future date and time.
- A pending request that is not accepted does not become a booked calendar session.
- A pending request that remains unaccepted for 24 hours after creation is automatically declined and does not create a calendar event. Every read or write checks the stored deadline first; an expired request returns declined status on read and rejects writes.
- A booked session remains booked while a deletion request is pending; it becomes cancelled only after all participants approve. The cancelled event remains in each participant's calendar until individually removed from its details.
- A session creation or calendar display that has not completed within two minutes ends its loading state with a clear timeout outcome; retrying creation must not duplicate a session that completed late.
- Sessions may overlap in time and remain separately visible on the calendar. If one session ends exactly when another starts, they do not overlap and both are allowed.
- A device time-zone change does not change the absolute scheduled time of an existing session; its displayed local time shifts according to the device's new time zone.
- A pending media upload is not available as session content until all session participants approve it; the uploader's submission counts as their approval.
- A session's notes and media remain associated with that session if its details are viewed later.
- When a session leaves the 12-month retention window, its session record, associated deletion-request, note, and media metadata, and local media files are deleted.
- Media other than JPEG images and MP4 videos, unreadable media, or media exceeding the per-session aggregate limits (25 MB for images, 100 MB for video) is rejected with an explanation and does not corrupt existing session content.
- Local storage unavailable or full is reported clearly; unsaved notes or media are not presented as successfully saved.
- If writing a photo or video to local storage fails partially or completely, the save operation fails, the app displays a window explaining the failure, and no media data or partial file is retained as saved content.
- Participants may update or remove their own notes and media. Removed notes and media are detached from the session and unavailable to the other participant; attempts to change another participant's content are denied.
- Inputs containing unsafe or offensive content are rejected according to the application's content rules.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The app MUST provide the account `wondertwinone1@gmail.com` as the trainer and two clearly identified mock users as trainees for the first phase.
- **FR-002**: The app MUST preserve existing login functionality and allow the named account to access the app through the existing login experience.
- **FR-003**: A trainer or trainee MUST be able to request a training session with an available user of the other role by specifying a start date and time and a positive duration; the session end time MUST be calculated from the start time and duration.
- **FR-004**: A session MUST identify its trainer, trainee, start date and time, duration, calculated end time, and state as pending, booked, declined, or cancelled.
- **FR-005**: The invited participant MUST be able to accept or decline a pending session request. The request MUST store a deadline 24 hours after creation. Before any read or write to a pending request, the app MUST check that deadline; if it has passed, the request MUST be automatically declined. A read MUST return the declined status and a write MUST NOT be applied. A declined request MUST NOT create or appear as a calendar event; only an accepted request becomes booked.
- **FR-006**: The app MUST prevent requesting or accepting a session with missing participants or an invalid date or time.
- **FR-007**: The app MUST show pending requests distinctly from booked sessions on a calendar, show cancelled sessions as cancelled events, and allow only each session's participants to view its details. Nonparticipants MUST NOT be able to read a session or its details.
- **FR-008**: A session participant MUST be able to add, view, and retain notes associated with a session in local storage.
- **FR-009**: A session participant MUST be able to add and view JPEG photos and MP4 videos associated with a session in local storage, with aggregate limits of 25 MB of images and 100 MB of video per session.
- **FR-010**: Session notes and media MUST be available to the participants assigned to that session within the app, overriding the SDD's signed-in-user data restriction for this phase.
- **FR-011**: The app MUST identify the author and session for each saved note or media item.
- **FR-012**: The app MUST provide two sample calendar events in the initial experience.
- **FR-013**: All user input MUST be validated and safely handled against SQL injection and other relevant cyber attacks. Data access MUST use safe query mechanisms where applicable.
- **FR-014**: User supplied text MUST be checked for swearing and derogatory terms before it is saved or displayed. Uploaded photos/videos MUST be reviewed for symbolism offensive to certain groups, violence, and nudity; the uploader's submission counts as their approval, and the media MUST remain pending and unavailable in session content until every other participant approves it. Content reporting is out of scope for this phase.
- **FR-015**: The app MUST clearly report validation and local storage failures and MUST NOT indicate that unsaved content was saved. If writing any part of a photo or video to local storage fails, the save operation MUST fail, a window MUST inform the user, and no media data or partial file MUST be retained as saved content.
- **FR-016**: In early iterations, session data MUST be accessible from only one device; the app MUST NOT make local session data available from another device.
- **FR-017**: A demo launch MUST start with its configured mock user already signed in. Mock users MUST NOT be able to sign in through the Google or Apple account sign-in flows.
- **FR-018**: Logging out of a mock-user demo session MUST clear the demo identity and return the user to the existing Google/Apple sign-in prompt.
- **FR-019**: Existing Google and Apple login and logout flows MUST remain available, and changes to authentication MUST include regression coverage for those flows.
- **FR-020**: A participant MUST be able to request deletion of a booked session. The session MUST remain booked until all participants approve the request; only then does it become cancelled. This rule overrides the SDD's event-change approval requirements for this phase.
- **FR-021**: Session creation and calendar display MUST use a two-minute timeout. If either operation has not completed within two minutes, the app MUST end its loading state and show a clear outcome. A timed-out session creation MUST be reconciled with local storage before retry so a late completion is not duplicated.
- **FR-022**: A media upload MUST remain pending and unavailable as session content until all session participants approve it. The uploader's submission MUST count as that participant's approval. Updating media MUST clear prior approvals and keep the updated media unavailable as session content until every other participant approves it again.
- **FR-023**: When a session falls outside the 12-month retention window, the app MUST delete the session record, all associated session deletion-request, note, and media metadata, and all associated local media files.
- **FR-024**: A session cancelled by unanimous approval MUST remain visible as a cancelled event on each participant's calendar until that participant removes it from the cancelled event's details. Removing it from one participant's calendar MUST NOT remove it from the other participant's calendar or delete shared session data.
- **FR-025**: A device time-zone change MUST NOT change the absolute scheduled time of existing sessions. The app MUST display those sessions in the device's new local time zone, shifting their displayed local time accordingly.
- **FR-026**: Sessions MUST be allowed to overlap in time and MUST appear separately on the calendar. Sessions where one ends exactly when another starts MUST NOT be treated as overlapping.
- **FR-027**: A participant MUST be able to update or remove only notes they authored and media they uploaded. Participants MUST NOT be able to update or remove another participant's notes or media. Removed notes and media MUST no longer be attached to the session or visible to the other participant.

### Key Entities *(include if feature involves data)*

- **User**: A Flex account with an identity and a fixed trainer or trainee role; the first phase includes `wondertwinone1@gmail.com` as trainer and two mock users as trainees.
- **Training Session**: A requested meeting between a trainer and trainee, with start date/time, duration, calculated end time, pending, booked, declined, or cancelled state, per-participant calendar visibility, and associated content.
- **Session Note**: Text supplied by a participant, associated with its author and a training session.
- **Session Media**: A photo or video supplied by a participant, associated with its author and a training session.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Session creation and calendar display each reach success or a clear timeout outcome within two minutes; neither operation leaves the user in an indefinite loading state.
- **SC-002**: All three initial accounts and both sample events are visible in the initial app experience.
- **SC-003**: In a walkthrough on the single device holding the app data, a participant can save and reopen a session note and a photo or video, with all saved items still associated with the correct session.
- **SC-004**: The app blocks attempts by a participant to modify or delete another participant's session notes or media, attempts by a nonparticipant to read a session they are not assigned to, and invalid or disallowed-content actions in the acceptance scenarios; each blocked attempt gives a clear outcome.
- **SC-005**: At least 90% of representative users can identify a booked session and locate its shared notes or media without assistance.

## Assumptions

- The existing login experience remains the source of access for the named account; this feature does not redefine authentication.
- The two mock users are clearly labeled sample accounts and are provided for first-phase demonstration.
- Each mock user is selected as the signed-in identity before its demo app launch; mock users are not authenticated through Google or Apple. Logging out clears that mock identity and returns to the existing Google/Apple sign-in prompt.
- For early iterations, all session data is stored locally and accessible from only one device. Remote synchronization and access from other devices are out of scope.
- The two sample events are demonstration data and do not represent real user bookings.
- Booked sessions can be cancelled only by a deletion request approved by all participants. Rescheduling is out of scope; a different time requires a separate session request.
- Session collaboration is limited to the trainer and trainee assigned to that session.
- Media is limited to JPEG images (25 MB combined per session) and MP4 videos (100 MB combined per session).
- Text checks cover swearing and derogatory terms; photo/video checks cover symbolism offensive to certain groups, violence, and nudity. Content reporting is planned for a future iteration.
- For this phase, this feature specification supersedes the SDD's event-change approval and signed-in-user data restrictions.
- The Android emulator phase uses Expo SDK 54 with Android API 36 compile and target settings, superseding NFS-01's Android 17 platform requirement.
