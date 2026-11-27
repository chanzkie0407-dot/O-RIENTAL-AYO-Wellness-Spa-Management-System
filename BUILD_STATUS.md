# O'RIENTAL AYO Spa — Build and Delivery Status

## What this package contains

This archive contains the shared React + TypeScript web application, Capacitor Android wrapper configuration, Supabase database migrations and Edge Functions, offline IndexedDB queue, responsive styles, and admin/therapist setup guides.

## Verification completed in this workspace

- Confirmed the full project archive contains all application, SQL, and Edge Function source files.
- Parsed all 12 TypeScript/TSX source files with the TypeScript parser: **0 syntax errors**.
- Added a reporting panel for daily, weekly, monthly, and custom-range revenue; filters support therapist and service.
- Added a separately stored appointment start time to transaction records and the database migration.
- Added editable business opening hours to the company settings defaults.

## Not compiled in this workspace

- **The production web build has not been completed.** `npm install` timed out while trying to download dependencies, and the local `node_modules` directory is not present. A syntax parse is not the same as a full type-check or production build.
- **No Android APK has been compiled.** Java 21 is present, but the Android SDK / Android Studio build tools are not configured in this workspace. The archive contains the Capacitor Android project configuration and the commands to generate the native Android folder and APK on a machine with Android Studio installed.
- The application has not been connected to a real Supabase project or tested with live multi-user accounts in this workspace.

## First setup required

1. Create a Supabase project and configure email authentication / SMTP.
2. Run the migrations in numeric order from `supabase/migrations/`.
3. Deploy all four Edge Functions and set `APP_SITE_URL` in Supabase.
4. Create the first Auth user and promote that account to `admin` as described in `README.md`.
5. Copy `.env.example` to `.env` and fill in the Supabase URL and public anon/publishable key. Never put the service-role key in the web app or APK.
6. On a computer with internet access, run `npm install` and `npm run build`; deploy the generated `dist/` directory to an HTTPS website host.
7. Install Android Studio and the Android SDK, then run the Capacitor commands in `README.md` to produce a signed release APK.

## Business defaults and confirmation points

- Massage and package prices/durations use the supplied price list.
- The package amounts are stored as the exact printed prices (₱1,100 and ₱900); the banner's 10% OFF is not deducted a second time.
- The printed list does not specify durations for the five specials. The current editable starter durations are Underarm Waxing 30 minutes, Lower Leg Waxing 45 minutes, Whole Leg Waxing 60 minutes, Body Scrub 60 minutes, and Foot Spa 60 minutes. Admin should confirm and update these before using the app for actual payroll/service scheduling.
- Booking minimum defaults to 60 minutes and the duration increment defaults to 30 minutes; both are editable by Admin.
- Home service adds ₱50 as shown in the supplied list.
- Live camera photos are captured at Time In and Time Out. This build does not perform automated face recognition or liveness detection; Admin visually checks the submitted photo.
- OT is filed by the therapist and requires Admin approval. The system does not automatically infer/approve OT from appointment duration; staff must file the actual start/end times and reason.
