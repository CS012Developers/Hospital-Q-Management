<<<<<<< HEAD
# CareQueue · Heal Campus

A mobile-first bilingual frontend prototype for appointment booking and live queue management. It uses Next.js App Router, React, TypeScript, and Tailwind CSS. All data is seeded locally and persisted in browser localStorage so the prototype runs without a backend.

## Run locally

1. Install Node.js 18.17 or later.
2. From this folder, run `npm install`.
3. Run `npm run dev` and open the local URL printed by Next.js.

Run the ETA helper unit tests with `npm test`.

Demo staff login accepts any email and password. Patient tokens and phone numbers are seeded in `lib/data.ts` (for example `GM-001` and `9876543000`). Use **Reset demo data** by clearing the `heal-campus-queue-v1` key in browser localStorage to restore the seed.

## Routes

- `/` patient landing page
- `/book` four-step booking and token confirmation
- `/track` token and phone lookup, live wait estimates, leave-home advice and patient feedback
- `/staff` staff queue dashboard and mock sign-in
- `/staff/appointments` day appointment list and slot capacity controls
- `/staff/analytics` queue evaluation charts and feedback summary
- `/staff/settings` queue duration, priority and grace-period settings
- `/display` public display board

## Data and ETA

`lib/api.ts` is the replaceable mock API boundary. `components/QueueContext.tsx` shares app state, simulates live refresh ticks, and persists changes. English and Kannada message dictionaries live in `messages/en.json` and `messages/kn.json`. ETA and queue ordering helpers are in `lib/eta.ts`:

`estimated wait = people ahead × department consultation duration + reported delay`

Priority categories are ordered before regular appointments when the clinic setting allows it, then by appointment time and arrival order. Leave-home time subtracts the entered travel duration and a 10-minute buffer.

## Prototype notes

This is a frontend demonstration. Authentication, WhatsApp delivery, QR scanning, calendar sync, notifications, audio announcements, appointment capacity enforcement, and automatic no-show timers need production service integration. The QR on the sample ticket is a visual placeholder. Voice input uses browser Web Speech API when available, with a text fallback.
=======
# Hospital-Q-Management
Q-Management is a digital queue management system that simplifies token generation, manages customer queues, reduces waiting times, and improves service efficiency.
>>>>>>> b44f4641ca2d77fbec5a162bfba8e2620b80b805
