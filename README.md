# CareQueue

CareQueue is a Next.js App Router application for Bengaluru hospital appointments and token queues. Next.js 16 and TypeScript power the frontend and server routes. Login uses a local JSON user store and signed httpOnly sessions; hospitals, departments, doctors, appointments, queue changes and preferences run locally in the browser.

## Local setup

1. Use Node.js 22 or newer. The demo needs no Supabase project, SMS provider, seed accounts, or environment variables.
2. Install and run:

   ```bash
   npm install
   npm run dev
   ```

   Open `http://localhost:3000`. `npm run build` produces a production build and runs TypeScript; `npm test` runs the unit tests; `npm run i18n:check` checks translation key parity.

## Demo accounts

Login automatically creates new accounts. Patients use any name, a 10-digit phone number and OTP `1234`; staff and admins choose a username and password. The same patient phone or staff/admin role and username returns to the saved account. User records, bcrypt password hashes, and the local session signing secret live under `data/`. A new staff/admin login is created on first use; for a presentation, create separate sample accounts such as `vishnu` and `admin` at the login screen with your chosen passwords.

The browser-local store starts with 6 Bengaluru hospitals, 4 departments per hospital, 2 doctors per department, and sample appointments for the current local date. Queue data is saved in browser localStorage and synchronized between open tabs on that browser profile.

## Data and access

- `/lib/api.ts` is the browser data-access layer. It initializes the local directory and sample appointments, saves new bookings and staff queue changes in browser localStorage, and syncs open tabs with storage events and BroadcastChannel.
- `app/api/auth/login`, `app/api/auth/me` and `app/api/auth/logout` manage local login and signed httpOnly sessions. [`proxy.ts`](proxy.ts) checks the session role on staff, admin, booking, tracker and hospital routes.
- Appointments store the selected slot as plain `HH:mm`; `lib/time.ts` formats the slot without a timezone conversion.
- Theme, language, and demo queue data are local to the browser. Account credentials and signed session secrets are stored under `data/` by the local server.

## Verification checklist

1. **Login and role rules:** With only `npm run dev`, log in as a patient with a new 10-digit number, any name and `1234`; create staff/admin usernames and passwords; reload and confirm the session persists; log out and confirm protected routes redirect.
2. **Appointment time:** Book `10:00` and confirm booking, token, tracker and staff/admin views show `10:00 AM`. Check `lib/time.test.ts` covers half-hour slots from 09:00 to 17:00 without Date/UTC conversion.
3. **Realtime status:** Open the app in two tabs in the same browser profile. Mark a token called/completed/no-show and verify both tabs refresh from the shared local queue state. Completion should stop counting the appointment as waiting and show feedback UI.
4. **Tracker position:** Search an exact token or phone. Verify the queue scope is hospital, department and date; priority, slot and token order are covered in `lib/queue.test.ts`; check position, people ahead and ETA.
5. **Voice:** Use Chrome or Edge and allow microphone access. Switch English/Kannada before asking for status, position, ahead count, ETA, now serving, leave time or doctor/room. Typed input works when speech recognition is unsupported. Kannada speech output requires a Kannada voice installed in the operating system; when absent, the answer remains visible in text.
6. **Kannada:** Switch language and verify navigation, preference, and seeded Kannada hospital/department/doctor labels. Manually inspect longer text on narrow mobile screens.
7. **PWA:** Open in a secure context (localhost is allowed), install from the browser menu, go offline and verify the offline page/banner. Enable browser notifications and verify a called token, within-three position and delay update.

## Known demo limits

The patient OTP `1234` is deliberately a demo bypass and is not suitable for deployment. Local browser data does not synchronize between different devices or browser profiles. Web Speech API availability and Kannada speech voices depend on the user's browser and operating system.
