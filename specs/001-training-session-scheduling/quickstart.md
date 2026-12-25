# Quickstart: Training Session Scheduling Validation

## Prerequisites

- Node.js and the package manager used by the repository.
- Android emulator using Expo SDK 54's API 36 compile and target settings from phase-specific NFS-01.
- Dependencies installed in `flex/`.
- Provider credentials for the existing Google or Apple login regression walkthrough.

## Start the app

```bash
cd flex
npm install
npm start
```

With `flexDemoUserId` set to one of the mock trainee IDs in `flex/app.json`, the app starts
signed in to that local demo identity. Logging out shows the existing Google and Apple login
prompt. Session records and media are local to this one device.

## End-to-end walkthrough

1. **Initial data and calendar**: Confirm the named trainer (`wondertwinone1@gmail.com`), two
   mock trainees, and two booked sample sessions. Check that trainer and trainee users can each
   choose a participant of the other role. Displayed calendar times use the device's current
   local time zone.
2. **Request and acceptance**: Request a future session with positive duration first as the
   trainer, then as a trainee in a separate demo run. Confirm the end is start plus duration,
   and the session stays pending until its invitee accepts. Declining creates no calendar event.
3. **Deadline and overlap**: Confirm pending requests have a 24-hour deadline. Open a request
   after its deadline and confirm it becomes declined; attempts to accept or decline an expired
   request fail. Create overlapping sessions and confirm they are allowed. A session ending at
   the exact instant another starts is also allowed.
4. **Time zone changes**: Note a session's displayed time, change the device time zone, and
   reopen/refresh the calendar. The time changes to the corresponding local time while the
   scheduled absolute instant stays the same.
5. **Participant notes**: Add notes in demo runs as both participants on the same device.
   Confirm participants can read notes and a non-participant cannot read the session. Confirm
   notes over 500 characters and configured swearing/derogatory terms are rejected. Only the
   note author can edit or remove it; removal hides it from both participants.
6. **Media approval and limits**: Add JPEG photos and MP4 videos within the per-session limits
   (25 MB combined JPEG images; 100 MB combined MP4 video). Confirm the uploader's approval is
   recorded, the other participant sees the upload in the approval queue, and no one sees it as
   session content until both have approved. Replace a file as its author and confirm approval
   is required again. Only the author can replace or remove an upload. Unsupported or over-limit
   files fail without saved metadata or files and show a failure window.
7. **Timeouts**: Delay session creation or calendar loading. Each operation must leave loading
   state with a success or clear timeout result within two minutes. After a creation timeout,
   retry the same request; the idempotency key reconciles a late save without a duplicate.
8. **Cancellation**: Request cancellation for a booked session. It remains booked until both
   participants approve. Once approved by both, the canceled event remains on each calendar.
   Remove it from one participant's calendar using its details and confirm it remains for the
   other participant. Declining a cancellation request leaves the session booked.
9. **Retention**: Use a session outside the 12-month retention window with linked deletion
   request, notes, and media. Confirm its session record, every associated metadata record, and
   every associated local media file are removed.
10. **Authentication regression**: Confirm the configured mock demo is signed in on launch.
    Log out and confirm the Google/Apple prompt appears. Verify that Google or Apple cannot
    authenticate a mock account. Run the existing provider login and logout walkthroughs with
    valid credentials and confirm ordinary provider profile/protected areas remain usable.

### Regression execution record

The live Google/Apple and emulator walkthrough has not been executed in this workspace because
the Android Debug Bridge (`adb`) is unavailable. The provider steps above remain to be run on an
emulator/device with working Google and Apple sign-in configuration.

## References

- [Specification](spec.md)
- [Data model](data-model.md)
- [Research decisions and scope notes](research.md)
