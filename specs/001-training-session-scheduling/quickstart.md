# Quickstart: Training Session Scheduling Validation

## Prerequisites

- Node.js and the package manager used by the repository.
- Android device or emulator meeting the Android 17.0 minimum target from NFS-01.
- Existing Expo app dependencies installed in `flex/`.
- A working existing Google or Apple login for the named trainer account.

## Start the app

```bash
cd flex
npm install
npm start
```

Open the app on one Android device or emulator. Use the existing login flow; confirm login and
protected navigation still work before validating the feature. Do not use a second device to
access this phase's locally stored session data.

## End-to-end validation scenarios

1. **Initial data and calendar**: Sign in as `wondertwinone1@gmail.com`. Confirm two mock
   trainees are available, two booked sample sessions appear, and calendar times match the
   device's local timezone.
2. **Request and acceptance**: In a trainer demo run on the device, request a future session
   with a trainee and confirm it is pending. End that run and start a demo run on the same
   device with the invited mock trainee set as the signed-in user before app startup. Accept
   and confirm the session becomes booked.
3. **Decline and conflict**: Decline a pending request and confirm it never appears as booked.
   Attempt to accept an overlapping request and confirm no conflicting booking is created.
4. **Participant notes**: Add notes in demo runs as each participant on the same device.
   Confirm the other participant can read them and an unrelated account cannot.
5. **Media**: Add supported image and video files within per-session combined limits. Confirm
   both participants can view saved files in separate demo runs on the same device. Try
   unsupported formats and files that exceed a combined limit; confirm they are rejected and
   no attachment is shown as saved.
6. **Input and storage failures**: Try invalid session fields and disallowed note content.
   Confirm errors are clear, unsafe input is not accepted, and failed local writes do not appear
   as successful saves.
7. **Regression**: Repeat existing Google/Apple sign-in and sign-out flows and confirm existing
   profile/protected areas remain usable.

## References

- [Specification](spec.md)
- [Data model](data-model.md)
- [Research decisions and scope notes](research.md)
