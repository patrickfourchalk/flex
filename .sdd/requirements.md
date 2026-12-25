# Flex: Platform for sports trainers

Status: draft

## Objective

This project's objective is to be a mobile application used by sports trainers and anyone looking to learn how to play sports at any skill level. The application should schedule training sessions between sports trainers and other users and display booked sessions on a calendar. Each session should store notes, images, and videos provided by the session's participants so communication between the trainer and trainee stays open and feedback can be shared within the application.

## Functional Requirements

- `FS-01`: The app must allow users to log in to Google or Apple accounts.
- `FS-02`: The app must require that a user logs in to an account.
- `FS-03`: The app must have a calendar tab along the bottom of the UI.
- `FS-04`: The calendar must display the current month and highlight the current day in the user's smartphone's local timezone on the first open of the calendar tab.
- `FS-05`: The calendar events must be assigned required start and end dates and times, and at least two participants.
- `FS-06`: The app must store calendar events for 12 months in the past and the future from the current month. After this window, event data is deleted.
- `FS-07`: The calendar must display all events where the user is a participant.
- `FS-08`: The app must allow any user assigned to a calendar event to add, modify, or delete calendar events to their and all other participants, once approval of the changes has been granted by all participants within 24 hours. The addition, modification, or deletion is canceled if it is denied or the request expires.
- `FS-09`: The calendar must display the events in the user's smartphone's local time.
- `FS-10`: The app must allow maximum 500 ascii character text notes to be added to a calendar event by any participant. This limit is enforced per participant.
- `FS-11`: The app must allow uploads of photos/videos attached to calendar events by any participant.
- `FS-12`: The app must block a user from adding another user as a participant to a calendar event until the other user has approved the request notification sent by the app.
- `FS-13`: The calendar must have the ability to display 12 months in the past and 12 months in the future.
- `FS-14`: The calendar must have an independent text notes field for every participant assigned to a calendar event.
- `FS-15`: Text notes, video, and photo attachments must be visible to all participants of the calendar event.
- `FS-16`: The calendar must only support JPEG image attachments with a combined maximum of 25 MB of image storage per calendar event.
- `FS-17`: The calendar must only support MP4 video attachments with a combined maximum of 100 MB of video storage per calendar event.
- `FS-18`: The app must only allow user data to be input if the user is logged in to an account.
- `FS-19`: All participants of a calendar event must be able to view notes, photos, and videos input by any other participant of the calendar event.
- `FS-20`: Notes, photos, and videos must only be allowed to be edited or deleted by the participant who created the data.
- `FS-21`: Mock accounts must only be used in a demo flow. They must be set to be the logged in user before the app is started for the demo.
- `FS-22`: Session data must be restricted to the signed-in user.
- `FS-23`: The app must validate all user inputs to check for offensive content (swearing, nudity, other inappropriate content) and cyber attacks (SQL injection).

## Non-Functional Requirements

- `NFS-01`: For this phase, the app must run in the Android emulator using Expo SDK 54 and TypeScript with Android API 36 compile and target settings. This phase-specific requirement supersedes the Android 17.0 platform minimum.
- `NFS-02`: The app should be designed to be formatted and used properly on Android smartphones in portrait orientation only.
- `NFS-03`: The app should have calendar and account login functionality in online mode only, and display a page with no functionality saying that the user is offline in offline mode.
- `NFS-04`: The app should communicate data with other processes and services in JSON.
- `NFS-05`: The app should communicate all dates and times in the format "YYYY-MM-dd HH-mm-ss.ffffff", where hours are in 24h format.
- `NFS-06`: The app should format all time data in UTC.
- `NFS-07`: The app should consider any user input in the form of text or uploaded data as untrustworthy.
- `NFS-08`: The app should validate any untrusted data before saving it into storage.
- `NFS-09`: The app should consider data being read from data storage as trusted.
- `NFS-10`: The app should allow participants of an event to save notes, photos, and videos from a calendar event.
- `NFS-11`: If the data uploaded to the app is exposed to participants who are not authorized to access said data, the data should be deleted.
