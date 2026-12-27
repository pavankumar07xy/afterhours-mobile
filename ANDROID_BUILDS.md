# Android builds

Package: `com.afterhoursindia.app`. Keep this identifier after publishing.
Display name: After Hours. Version: 1.0.0. Android version code: 8.
The linked Expo slug remains `mobile` to preserve the existing EAS project.

Run commands from this directory.

## Testing APK

```powershell
npx eas-cli@latest build --platform android --profile preview
```

Sign in to the authorized Expo account if prompted. EAS will provide the build
page and, on success, an APK installation link. This profile is a standalone
internal build and does not require Metro.

Ensure EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY are
configured for the EAS environment used by preview. Never include service-role,
OAuth client-secret, or webhook-secret values in the app.

## Development client

```powershell
npx eas-cli@latest build --platform android --profile development
npx expo start --dev-client
```

## Play Store AAB

Only after the security configuration and device tests in ../SECURITY_STATUS.md
are complete:

```powershell
npx eas-cli@latest build --platform android --profile production
```

Increase android.versionCode before each subsequent Play upload. If this EAS
project uses remote version management, verify the remote version instead of
assuming the local versionCode is authoritative. The AAB is for Play Console;
it cannot be installed directly like an APK. Store submission requires its own
signing, listing, privacy, and testing setup.
