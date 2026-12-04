# Night OWL (test deployment on Vercel)

## 1. Database (free)
1. Create a free project at neon.tech. Copy the connection string (starts with postgresql://).

## 2. Admin login
1. Run `node tools/gen-admin.js` on your computer. Copy ADMIN_PASSWORD and ADMIN_TOTP_SECRET.
2. In Google Authenticator: Enter a setup key, paste ADMIN_TOTP_SECRET, Time based.

## 3. GitHub
1. Create a new private repository and upload this folder's contents (db.json, .env and node_modules are ignored by .gitignore).

## 4. Vercel
1. Import the GitHub repository. Framework Preset: Other. Leave Build and Output settings empty.
2. Settings > Environment Variables (all environments):
   - DATABASE_URL = the Neon connection string
   - ADMIN_PASSWORD and ADMIN_TOTP_SECRET = from step 2
   - TEST_SHOW_CODES = 1   (TEST ONLY: shows the sign-up code on screen)
   - Optional real email: SMTP_URL and MAIL_FROM
   - Voice rooms (optional, free LiveKit Cloud project): LIVEKIT_URL (wss://YOUR-PROJECT.livekit.cloud), LIVEKIT_API_KEY, LIVEKIT_API_SECRET
   - Optional Microsoft sign-in: MS_CLIENT_ID, MS_CLIENT_SECRET, MS_REDIRECT_URI (https://YOUR-SITE.vercel.app/auth/ms/callback)
3. Deploy. Open https://YOUR-SITE.vercel.app and https://YOUR-SITE.vercel.app/admin

## Where to see sign-up codes
- Test mode (TEST_SHOW_CODES=1): the code appears on the verify screen. No email needed.
- Without SMTP_URL: the code is also printed in Vercel > your project > Logs (look for DEV MAIL). Logs are kept only briefly.
- For real students: remove TEST_SHOW_CODES, set SMTP_URL and MAIL_FROM so the code is emailed.

## Test checklist
1. Sign up with an email ending @demo.edu (demo university). Verify with the code.
2. Admin > University setup: set the real email domain and zones (keep the demo ones for now).
3. Admin > Emergency numbers: add numbers (needs a second admin, or add env SINGLE_ADMIN=1 for testing).
4. Second browser: sign up another student, apply as helper (name Demo Helper, reg no 1001), approve in Admin > Volunteers.
5. Helper: Helper tab > opt in > Go on duty. Student: Help tab shows the radar, then Get help > send.
6. Helper accepts, chat, student resolves and rates. Check points and Store.
7. Report a helper: they are put on hold; unblock in Admin > Reports.
8. Lounge tab: create a public room and a private room (PIN) with two accounts. Chat, leave as host (host passes on), close room.
9. Music room: host creates a Music room, a second account joins, host picks them in Host controls > Allow adding songs. Paste a YouTube link, tap Tap to listen. Each person can queue one song at a time.
10. Voice room (needs LiveKit settings): create a Voice room, a second account joins muted and taps Raise hand, the host picks Invite to stage, then that person taps Turn on mic. Use headphones on both devices. The talking person's avatar gets a glowing ring.
11. Type "chest pain" in a request: SOS shows and nothing is sent.

## Known limits of this test build
- All data is stored as one record in Postgres. Fine for a handful of testers. Two people saving at the same instant can overwrite each other, so a message may rarely be lost.
- Voice needs a LiveKit account (free tier). Music uses YouTube's own embedded player, so some videos may refuse to play. Browsers need one tap (Tap to listen) before audio starts.
- Not built yet: ID text check on Vercel, speaking-time limits, per-university ad control.

## Admin panel (new layout)
- The first admin (from ADMIN_PASSWORD) is the platform admin. A university picker at the top switches between universities and demo sandboxes.
- Universities tab: Add a university (name + email domain). It shows the new university admin's ID, password and authenticator key once. Then set its zones, tenant ID and ID-card template in University setup.
- Demo mode (Universities tab): Turn demo ON for a university. The login page then shows Demo as student / Demo as helper. The demo is a separate sandbox with about 40 fake students and helpers, requests, reports, applications, rooms and approvals. Live data is never touched. A helper accepts demo requests automatically after a few seconds. Reset demo data restores the sample data. Demo switches itself off after 8 hours.
- A yellow DEMO strip shows in the admin panel and in the app while in the sandbox.
- Home content: the five time messages ({t} = live time), daily safety tips and the Fun Lounge terms. Changes need a second admin, or SINGLE_ADMIN=1 for testing.
- Helplines tab: the emergency numbers (112 is always shown first).
- Fun Lounge tab: live rooms with Close room, and member reports with the reported messages.

## Complete feature list
### Student and helper app
- Sign up and sign in: email plus verification code, or Sign in with Microsoft (university tenant only). Demo buttons appear when the admin turns demo on.
- Home: live time-aware message, daily safety tip, helper radar (counts only), Get help, Same as last time, category tiles, helplines card.
- Buzzer alarm (red button at the bottom): press, a 5-second countdown with Cancel, then a loud siren with a flashing screen and vibration. Tap "I am safe: turn off" to stop. A 112 button sits next to it. Test the sound under Me > Test buzzer sound. Phone volume and silent mode still apply, and the screen is kept awake while it runs.
- Help flow: category, location (GPS zone or pick), optional note, emergency words open SOS, anonymous chat with masking of phone numbers, emails and links, resolve and rate, report a helper.
- Helper: apply with ID photo and selfie, on-duty toggle, opt-in categories, ping cards with distance band only, accept, chat, points, store and redeem.
- Fun Lounge: chat, ideas, music (YouTube queue) and voice rooms; public or private with PIN; temporary round avatars and names; host controls, co-host, host handover, raise hand and stage invites; report; rooms deleted on close.
- Me: edit details with password, test buzzer, log out. Installable on the home screen with the Night OWL owl logo.
### Admin panel
- Admin login: ID, password and authenticator code. Platform admin picks any university.
- Universities: add a university, demo mode on/off, reset demo data, open live or demo sandbox.
- Volunteers: ID photo and selfie review, roster match, approve, reject, block, unblock.
- Reports: held helpers with chat evidence, unblock or block.
- Helplines, Home content (time messages, tips, Lounge terms), University setup (zones, ID template, tenant ID), Ads manager with timers and kill switch, Approvals by a second admin, Fun Lounge moderation, Security (password change, add admin), Audit log.

## Admin dashboard (v4)
- Sidebar with icons and waiting-count badges, top bar with the university picker, colourful stat cards (students, helpers on duty, requests and resolved today, pending applications, open reports), a 7-day requests chart, needs-by-category bars, helper status split, an attention list and recent activity. Pending applications are listed first in Volunteers.
- Works on laptops and phones (the sidebar becomes a scrolling bar on small screens). The Ads tab and ad changes are visible only to the platform admin.

## Security review (done in this build)
Checked and fixed:
- Login, code and sign-up attempt limits now persist in the database, so they hold across Vercel server instances.
- An admin authenticator code can be used only once (replay blocked).
- Session tokens are stored hashed in the database; logout clears the cookie.
- Only the platform admin can view or change ads and the ad kill switch (a university admin could previously change ads platform-wide).
- Added a Permissions-Policy header (camera off; location and microphone only for this site).
Already in place: hashed passwords (scrypt), HttpOnly, Secure, SameSite=Strict cookies, JSON-only POSTs (CSRF), escaped output, sandboxed ad frames, images type- and size-checked, tenant isolation on every admin action, PIN lockouts, emergency words never go to peers.
Not a professional penetration test. Before real students use it: get an independent security review, move to a proper database schema with row-level security, keep TEST_SHOW_CODES off, and use real SMTP.

## Version 5 changes
- New app look: dark glass theme with gradients (like the Calm reference) and a light theme. Toggle with the sun/moon button (top right) or Me > Appearance. The choice is remembered.
- Installable like a native app: open the site on a phone, then Add to Home Screen (Safari: Share > Add to Home Screen; Chrome: menu > Install app). It opens full screen with the owl icon, works around phone notches, and caches the app shell.
- Home: profile picture, time message, tip, helper radar, Get help, category tiles with coloured icons, helplines.
- Fun Lounge: the music player is inside the Music card with Tap to listen, Pause/Play, Mute/Unmute and Sync, plus the player's own controls. The room updates in place, so the player never reloads. Raise hand / Lower hand and voice work in every room type. Members are round avatars; the person talking glows.
- SOS (was Buzzer): press SOS, 5-second countdown with Cancel, then the alarm. To turn it off, take a selfie that must match the profile picture (Me > Profile picture). After 3 failed tries, or if the camera or face data is unavailable, the account password can be used. A 112 call button stays on screen.
- Demo mode: demo helpers receive a sample request alert within seconds, accept, chat with the student and finish it to earn points. A demo student can press Simulate a helper accepting. Any demo user can add and play songs in the music room. Voice is simulated in the demo when LiveKit is not set up.

## Privacy and limits to know about
- The face data (a 128-number code plus the profile photo) is biometric, so it needs consent (the app asks) and a place in your privacy notice. Check India's DPDP rules with the university.
- The face check runs in the browser and the server compares the result. Real selfies in dim light can fail, which is why the password fallback exists. Test with real phones and adjust the match limit (0.55) in nightowl-core.js if needed.
- A web page cannot stop someone from closing the browser, so SOS protects against casual switching off, not against a determined attacker. A native app would be stronger.
- Phone volume and the silent switch still apply to the alarm.
- Live voice needs LiveKit settings; YouTube playback needs internet. I tested both flows only up to the point my test environment allowed.

## If the site shows a Vercel error (500, FUNCTION_INVOCATION_FAILED)
1. Open https://YOUR-SITE.vercel.app/api/health . It shows, without any secrets, the Node version, whether the database connects (and a plain-words reason if not), and whether ADMIN_PASSWORD and ADMIN_TOTP_SECRET are set.
2. If it shows "Startup error", a file is missing from your GitHub repository (usually nightowl-core.js). The repository root must contain: api, public, nightowl-core.js, package.json and vercel.json.
3. For the exact error line, open Vercel > your project > Logs, set the filter to Errors, and open the failed request.
