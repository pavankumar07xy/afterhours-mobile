# After Hours mobile app

## Supabase enquiries

The Book screen submits to `public.project_enquiries` through `src/lib/supabase.ts`.
Set these values in the ignored `.env` file (see `.env.example`):

```ini
EXPO_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
```

Use the project URL and publishable key from your Supabase dashboard. Never use
a secret or service-role key in the mobile app.

Run the SQL files in `supabase/migrations` in filename order using the Supabase
SQL Editor, skipping migrations already applied. The enquiry security migration adds
status and restricts anonymous access to inserting the eight public form fields.
It retains existing enquiries and prevents public reads, updates and deletes.
Its email constraint applies to new writes without rejecting old enquiry data.

Restart Expo after changing `.env`. Submit an enquiry from Book and verify the
new row in the dashboard's Table Editor. Submission intentionally does not request
the inserted row because public SELECT access is disabled.

## Client accounts and email recovery

### Client projects

Apply `supabase/migrations/20261111000003_create_client_projects.sql` to enable
Account → View My Projects. In the Supabase Table Editor, trusted staff can create
`client_projects` rows with the client's Authentication user UUID as `client_id`,
a title. Description and status are optional; workflow stages are planning,
in_progress, review, and completed. Clients can read only their assigned rows; clients cannot create, edit,
delete or assign projects. There is no shared admin credential in the app.
The migration is prepared locally and must be applied to the hosted project.

### Account setup

After the enquiry setup, apply
`supabase/migrations/20261111000002_secure_client_accounts.sql` in the SQL Editor.
It adds profiles and links enquiries to their signed-in owner. Authenticated users
can read only their own enquiries; guest enquiries remain unreadable by clients.
Do not re-run the initial enquiry setup after this migration.

Keep the Supabase Email provider and email confirmation enabled. In
Authentication → URL Configuration → Redirect URLs, allow the callback addresses:

```text
mobile://auth/callback**
http://localhost:8083/auth/callback**
```

`getAuthRedirectUrl` generates a callback with `intent=signup` or `intent=recovery`.
Add the exact production web origin and callback path when deploying. If Expo uses
a different local port, allow that local callback too. Use a development or release
build for stable native email links; Expo Go callback addresses vary by development
host. The existing native URL scheme is `mobile` in `app.json`.

`src/app/auth/callback.tsx` verifies the emailed session, shows email confirmation
or a password update form, and removes tokens from the browser URL after exchange.
Invalid/expired links show a recovery message. Sign in after confirming your email
if you open the email on a different device. Test email delivery and real device
callbacks before release; browser fixtures do not prove email delivery or RLS.

Run `npm run lint` and `npm run typecheck`. The lint script explicitly targets
`src` and `components` because the current Expo lint wrapper looks for
a root `app` folder even though routes are under `src/app`.

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **src/app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Android builds

See [ANDROID_BUILDS.md](ANDROID_BUILDS.md) for APK and Play testing builds.
