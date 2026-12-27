# Mobile cleanup verification

Reviewed 2026-11-12.

## Changes

- Removed 13 unreachable starter components/hooks/style files, 25 unused starter artwork files, and the starter reset script.
- Removed the reset-project command and documentation that instructed resetting the working app.
- Removed unused direct dependencies: @expo/ui, expo-glass-effect, expo-symbols and react-native-svg; npm removed 16 packages in total.
- Replaced the Expo iOS icon and web favicon configuration with the existing After Hours icon.
- Corrected the home notification button's accessibility label.
- Removed the stale dist web export and empty legacy source folders. Active routes remain in src/app.

## Verification

- ESLint and TypeScript passed after cleanup.
- Expo Doctor: 20/20 checks passed after dependency removal.
- Android production JavaScript/Hermes export passed (1,747 modules). This verifies bundling, not a signed native build or real-device behavior.
- Configured icon asset paths exist.
- The old Metro cache was unreadable; Metro automatically rebuilt it and export succeeded.

## Remaining findings

npm audit reports eight moderate dependency warnings from one minimatch advisory,
GHSA-g3hv-75wg-m249, through Expo fingerprinting and TypeScript ESLint tooling.
A non-forced npm audit fix did not resolve them. npm's forced remedy proposes
an incompatible Expo downgrade to SDK 52; it was not applied. Review a compatible
upstream update before release rather than treating the audit as clean.

Authentication, booking, private project access, chat and push delivery still need
real Android device verification. Existing downloaded APKs do not contain this
cleanup: generate a new preview APK to install the revised app.

## Native authentication redirect fix (2026-11-12)

Native auth uses the explicit mobile://auth/callback scheme. Google sign-in omits
an unnecessary intent query; signup and recovery retain their intent. Web still
uses its current origin. Regression checks: npm run check:auth-links. Lint,
TypeScript and Android Hermes export passed.

Replacement preview APK build (version code 3):
https://expo.dev/accounts/pavanexes-team/projects/mobile/builds/e213ba48-3b45-4e08-9718-87e6c4782bb5

Hosted Auth URL configuration could not be inspected or changed: the connector
has no Auth config tool and Supabase CLI has no access token. The owner must save
the exact three mobile Redirect URLs documented in GOOGLE_SIGN_IN.md. Hosted
configuration and real-device sign-in remain unverified.

## Android bottom navigation overlap fix

The bottom tab bar now uses useSafeAreaInsets: its height is 65 plus the device
bottom inset, and bottom padding is 8 plus that inset. This preserves the existing
tab content height while reserving space for Android navigation controls and iOS
home indicators. Tabs hide when the keyboard opens.

Lint, TypeScript and Android Hermes export passed. A physical Android phone was
not available for checking gesture navigation and three-button navigation.
Android version code is now 4; install the new APK to verify on the affected phone.

## Intermittent screen content displacement

Updated Android version code: 5.

Inactive ScreenBackdrop routes now use opacity rather than display:none. They
retain layout measurements and scroll state while pointer events and accessibility
remain disabled. Every route still has an opaque backing and clipped bounds.

All 28 content entrance animations across the mobile screens/cards now pass through
getEntranceAnimation. Android skips these native entrance transforms; iOS and web
retain them. The red animated background and splash animation remain unchanged.
This addresses likely layout/animation contributors identified from the screenshot;
real-device confirmation of the original intermittent defect is still required.

Lint, TypeScript and Android Hermes bundling passed. Replacement APK build:
https://expo.dev/accounts/pavanexes-team/projects/mobile/builds/774cab12-886c-435b-b67a-51ef9b746b80

The version-5 APK includes the earlier auth callback and bottom safe-area fixes.

Browser verification: three cycles through Services, Work, Book, Account and Home,
with service card ordering and Websites/All filters, use isolated synthetic auth,
REST and Realtime fixtures in tools/store-preview/verify-navigation.cjs. Initial
fixture errors were traced to intentionally closed mock notification sockets and
corrected in the fixture; no production backend changes were made.
Final browser navigation check passed: all three cycles completed successfully
without page errors using a Realtime fixture matching the client's Phoenix frame
format. This verifies browser layout/navigation only, not native rendering.
