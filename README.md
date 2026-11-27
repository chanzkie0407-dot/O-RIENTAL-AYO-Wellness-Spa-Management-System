# O'RIENTAL AYO Wellness Spa — Management Portal

A responsive React + TypeScript application with one shared codebase for the web and Android. Android packaging uses Capacitor. The data layer uses IndexedDB (Dexie) for local records and a Supabase project for authentication, private photo storage, role-based database access, and cross-device sync.

## What is included

- Admin workspace: dashboard, daily transactions, therapist management, attendance verification, OT approval queue, reports/payslips, settings, and activity/login logs.
- Therapist workspace: live-camera Time In/Time Out, own schedule, own daily earnings, OT request filing, and OT status.
- Price list imported from the supplied flyer: 10 AYO massages, 2 packages, 5 specials, and the ₱50 home-service charge.
- The massage/package durations follow the supplied list. The flyer does not show durations for the five specials, so their initial durations (Underarm Wax 30m, Lower Leg Wax 45m, Whole Leg Wax 60m, Body Scrub 60m, Foot Spa 60m) are editable starter values and should be confirmed with the spa before staff use. Package prices are stored at the printed ₱1,100 and ₱900 amounts; the 10% OFF banner is informational and is not deducted a second time.
- Global editable service prices/durations plus transaction-specific price and duration overrides.
- Editable minimum booking duration and duration increment. Defaults are 60 and 30 minutes.
- Local pending-operation queue. New transactions, attendance events/photos, OT requests, and login records are held locally while offline and retried when online.
- Supabase Auth: therapist passwords are never readable from the admin interface. Staff set their password through their invitation/reset link. Admin can trigger a reset email only.
- Protected transaction update/delete: the assigned therapist's password is verified by a server-side Edge Function before the service-role operation runs. There is no direct transaction update/delete RLS policy.
- Private attendance-photo bucket. Admin sees time-stamped photos through short-lived signed URLs.
- Append-only database audit log and login tracker. Staff roles have no update/delete policies; database triggers reject update/delete attempts on the log tables.
- Daily, weekly (Monday–Sunday), monthly, and custom-range sales/revenue reports with therapist and service filters, plus a print-ready payslip view. Use the browser/Android print action to save a PDF.
- Appointment start time is stored separately from record creation time and is editable through the protected transaction-change workflow.

## Main technologies

| Layer | Technology |
|---|---|
| Shared UI | React 19 + TypeScript + Vite |
| Android wrapper | Capacitor 7 |
| Camera | Capacitor Camera (Android) + browser `getUserMedia` (web/tablet) |
| Local data | Dexie / IndexedDB |
| Cloud auth + database + photo storage | Supabase |
| Authorization | Supabase Row Level Security + Edge Functions |

## Project structure

```text
oriental-ayo-spa/
├── public/
│   ├── ayo-mark.svg
│   ├── manifest.webmanifest
│   └── sw.js
├── src/
│   ├── App.tsx                  # Role routing and workspace screens
│   ├── main.tsx                 # React entry point and service-worker registration
│   ├── styles.css               # Responsive green/cream interface + print styles
│   └── lib/
│       ├── catalog.ts           # Flyer prices, company defaults, money/date helpers
│       ├── db.ts                # Dexie / IndexedDB schema and sync outbox
│       ├── supabase.ts          # Public Supabase client configuration
│       ├── sync.ts              # Pending-operation push and role-scoped pull
│       └── types.ts             # Shared app data types
├── supabase/
│   ├── config.toml
│   ├── migrations/20261128000000_initial_schema.sql
│   ├── migrations/20261128000001_transaction_service_time.sql
│   └── functions/
│       ├── create-therapist/index.ts
│       ├── reset-therapist-password/index.ts
│       ├── secure-transaction-change/index.ts
│       └── complete-password-setup/index.ts
├── .env.example
├── capacitor.config.ts
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## 1. Supabase setup (required for real staff accounts and cloud sync)

1. Create a Supabase project and keep its project URL, publishable/anon key, and service-role key available. **The service-role key must remain on the Supabase server and must never be put in the Vite `.env` file or the Android app.**
2. In Supabase, enable Email provider under **Authentication → Providers**. Configure the SMTP/email delivery settings before sending staff invites or password-reset emails.
3. Open **SQL Editor** and run the migration files in order: `20261128000000_initial_schema.sql`, then `20261128000001_transaction_service_time.sql`. The second migration is safe to run even when the `service_time` column was created by the first migration.
4. Under **Authentication → URL Configuration**, set the Site URL to the deployed website URL. Add your website callback URL and `https://localhost/` to the Redirect URLs list for testing the Capacitor Android WebView. For deployed Android invite/reset links, use the same hosted site URL so the password setup can complete in the browser before the therapist signs in to the APK.
5. Deploy all four functions from this project using the Supabase CLI:

   ```bash
   supabase login
   supabase link --project-ref YOUR_PROJECT_REF
   supabase db push
   supabase functions deploy create-therapist
   supabase functions deploy reset-therapist-password
   supabase functions deploy secure-transaction-change
   supabase functions deploy complete-password-setup
   supabase secrets set APP_SITE_URL=https://YOUR-WEB-APP-DOMAIN
   ```

   The Supabase runtime supplies `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` to deployed Edge Functions. Do not expose `SUPABASE_SERVICE_ROLE_KEY` in frontend variables.
6. Create your first admin login in **Authentication → Users → Add user**. Use an email address controlled by the spa owner/admin. The migration's auth trigger creates a default therapist profile for every new Auth user. Promote the first account by running this in SQL Editor:

   ```sql
   update public.profiles
   set role = 'admin', full_name = 'Spa Administrator'
   where email = 'YOUR-ADMIN-EMAIL';
   ```

   Replace the email and display name. Do not promote staff accounts unless they should have full admin access.
7. Review **Authentication → Policies** and confirm RLS is enabled on every table. The migration enables the policies and creates the private `attendance-photos` bucket.

## 2. Configure and run the web app

Requirements: Node.js 20 or newer and npm.

```bash
cp .env.example .env
```

Edit `.env` and supply the Supabase project URL and public anon/publishable key:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_OR_PUBLISHABLE_KEY
```

Then install, test, and build:

```bash
npm install
npm run dev
```

Open the local Vite URL shown in the terminal. For a production static web build:

```bash
npm run build
npm run preview
```

Deploy the generated `dist/` folder to a static HTTPS host (for example, Netlify, Vercel, Cloudflare Pages, or your own HTTPS web server). Configure the same `.env` values in the host's build environment. Do not use a plain HTTP production origin because browser camera access requires a secure context (HTTPS).

The app registers a small service worker and stores operational records in IndexedDB. For browser offline operation, sign in once while online and open the app at least once so the shell and local profile are cached. The Supabase session and cached profile support returning to the app offline; new sign-ins, email invitations, password resets, protected transaction edits/deletes, and cross-device sync require internet.

## 3. Build the Android APK

Requirements: Node.js 20+, Java 21, Android Studio, and an Android SDK installed through Android Studio. This workspace did not have an Android SDK configured, so the APK must be compiled on a machine with those Android tools installed.

From the project root, after setting `.env`:

```bash
npm install
npm run build
npx cap add android       # run once only
npx cap sync android
npx cap open android
```

In Android Studio:

1. Let Gradle sync finish and install any SDK packages Android Studio requests.
2. Check `android/app/src/main/AndroidManifest.xml`. Add the following permission above the `<application>` element if the plugin manifest has not already merged it:

   ```xml
   <uses-permission android:name="android.permission.CAMERA" />
   ```

3. Confirm the package/application ID is `ph.orientalayo.spa` (set in `capacitor.config.ts`).
4. Connect an Android phone/tablet or use an emulator. Run once and grant the camera permission when requested.
5. For an installable debug APK, choose **Build → Build Bundle(s) / APK(s) → Build APK(s)**. Android Studio places the APK under `android/app/build/outputs/apk/debug/`.
6. For a release APK, configure a signing key in **Build → Generate Signed Bundle / APK**. Keep the keystore and passwords private and backed up.

Whenever web code changes, rebuild and sync the shared app before opening Android Studio:

```bash
npm run build
npx cap sync android
```

The same React/TypeScript components are used by the website and the Android WebView; there is no second Android UI to maintain.

## 4. Admin user guide

1. **Sign in:** Use the admin account created in Supabase Auth. Do not share the account; create separate logins for staff.
2. **Therapists:** Open *Therapists → Add therapist*. Enter their name, email, contact, daily allowance, quota, quota percentage, under-quota pay, and duty hours. The app sends an invitation email. The therapist sets their own password; the admin never sees it. Use *Send password reset* to send a secure reset email later.
3. **Service settings:** Open *Settings*. Edit service base price and default minutes, activate/hide services, or add a service. The booking-rule panel controls the minimum duration and increments. Save the master list to publish changes across devices.
4. **Company information:** In *Settings*, edit the business name, branch addresses, contact numbers, and opening hours. The information is used in payslips.
5. **New transaction:** Open *Transactions → New transaction*. Enter the client, choose the therapist, date, payment state, and one or more services. Each line's minutes and unit price can be overridden for that client. Toggle *Home service* to add ₱50. Review the calculated total and save.
6. **Daily records:** Choose a service date and search client/therapist/service names. Use *View* to inspect a record. Use *Edit* or *Delete* for a completed record. The assigned therapist must enter their own password to authorize the operation; the backend verifies it and writes an audit event.
7. **Attendance:** Open *Attendance*. Review therapist, event type, timestamp, device information, and the captured photo. Photos are stored in the private Supabase bucket and presented through expiring signed links.
8. **OT Requests:** Open *OT Requests*. Read the submitted date, start/end time, duration, client/task, and reason. Add remarks and choose *Approve OT* or *Reject*. Only approved OT is included in payroll calculations.
9. **Reports & Payroll:** Select the therapist and pay-period dates. The page calculates each attended/sales day, quota outcome, base pay, exact-target quota bonus, approved OT, deductions entered for the payslip, and net pay. Choose *Print / Save PDF* to produce a payslip.
10. **Activity Log:** Review the audit log or login tracker. The tables have no staff delete/update policy, and database triggers reject log mutation.
11. **Sync:** Use the *Sync* control when back online. The app retries locally queued transactions, attendance photos, OT filings, and login events.

## 5. Therapist user guide

1. Open the invitation email on a device with internet and follow the link. Set a private password with at least 10 characters. This is a required first-login step.
2. Sign in with your own email and password. The therapist portal only displays your own schedule, attendance, earnings, and OT status.
3. **Time In:** Choose *Time In / Time Out*. The front camera opens. Allow camera access, position your face inside the guide, and capture the live photo. Do not close the app before the attendance save finishes.
4. **Time Out:** At the end of your shift, open the same page and capture another live front-camera photo. The screen selects Time Out after a same-day Time In; on a new date, it starts with Time In.
5. **My Schedule:** Select a date to view your scheduled duty hours and client services assigned to you.
6. **My Earnings:** Review your sales, daily quota status, base/no-quota pay, quota bonus, and approved OT estimate. Final payroll is controlled by the configured rules and admin approvals.
7. **OT Status:** File OT with the date, start/end time, client/task, and a clear explanation. Your request remains pending until Admin approves or rejects it. Rejected and pending OT is not paid in the approved-OT calculation.
8. **Offline:** Already-signed-in staff can record attendance and submit OT while offline; these are queued locally and synced later. Keep the same device connected periodically. Do not clear browser/app storage while there are unsynced records.

## 6. Payroll calculations implemented

For each calendar day with a Time In record or at least one client transaction:

- **Daily client sales** = sum of all assigned transaction totals for that therapist and date.
- **Quota met** = daily sales greater than or equal to the therapist's quota target.
- **Quota bonus** = quota target × bonus percentage. The bonus is calculated on the target amount only, never on sales above the target.
- **Daily pay if quota met** = base daily allowance + quota bonus.
- **Daily pay if quota not met** = configured base pay if no quota was reached.
- **OT hourly rate** = base daily allowance ÷ scheduled duty hours. For overnight shifts, duty hours are calculated across midnight.
- **Approved OT amount** = approved OT hours × OT hourly rate.
- **Net pay** = daily pay total + approved OT amount − deductions entered in the payslip view.

Example: daily allowance ₱200, target ₱1,000, bonus 10%, under-quota base ₱200. At sales of ₱1,000 or above, pay is ₱200 + ₱100 = ₱300. At sales below ₱1,000, pay is ₱200. Sales of ₱1,500 still earn only the ₱100 quota bonus.

## 7. Important safeguards and operating notes

- The app captures a **live camera image** at Time In/Time Out. It does not run automated facial recognition, identity matching, or biometric liveness detection. Admin performs the visual check against staff records. For stronger identity assurance, add a dedicated liveness/face-verification service after obtaining appropriate consent and legal review.
- Attendance photos contain personal information. Restrict access, publish a clear staff privacy notice, decide a retention period, and configure backups/access controls in Supabase consistent with Philippine privacy requirements and the spa's policies.
- Local-first means offline records are queued on the device until the connection returns. It is not a substitute for regular server backups. Avoid clearing site/app storage until the sync indicator reports completion.
- Protected transaction edit/delete intentionally requires internet because the assigned therapist's password is verified server-side. No password is stored in the local database.
- OT is filed by the therapist and approved/rejected by Admin. The therapist must file actual early-start, after-shift, or manager-requested OT hours with the correct times, client/task, and explanation. The app does not automatically approve OT or infer a manager request from appointment times; staff must submit the request for Admin review.
- Admin and therapist sessions use Supabase Auth. Never expose the service-role key in frontend code, email, or the APK.
- Audit/login records are append-only for ordinary application roles and protected by database triggers. A Supabase project owner with database-owner/service-role access can still alter the database itself; keep project ownership and service credentials tightly controlled.

## 8. Updating the application

- Change initial flyer defaults in `src/lib/catalog.ts` and mirror changes in the SQL seed section if creating a fresh Supabase project.
- Runtime prices, durations, company details, and booking rules are editable in the Admin Settings screen and stored in `spa_settings`.
- Change screen/layout styling in `src/styles.css` and workspace logic in `src/App.tsx`.
- Update database structures through a new numbered migration in `supabase/migrations/`. Do not edit production tables manually without a migration/back-up plan.
- After a frontend update, redeploy `dist/` to the website and run `npx cap sync android` before rebuilding the APK.
