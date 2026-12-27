# Enable Google sign-in

The app includes Continue with Google for web and native. The Supabase Google
provider must be enabled before it works.

1. In Google Cloud Console, configure Google Auth Platform branding, audience,
   and OAuth consent. If the app is in Testing, add the intended test users.
2. Create an OAuth client of type Web application. Add this authorized redirect URI:
   `https://hclioozqazmtebglbhnl.supabase.co/auth/v1/callback`.
3. In Supabase Authentication → Sign In / Providers → Google, enable Google,
   enter that client ID and client secret, and save. Keep the secret in Supabase;
   never put it in the mobile app or commit it.
4. In Supabase Authentication → URL Configuration, allow the app callbacks:
   - `http://localhost:8082/auth/callback` for the current local web server.
   - `http://localhost:8081/auth/callback` if using the default Expo port.
   - `mobile://auth/callback` for Google sign-in in an installed build.
   - `mobile://auth/callback?intent=signup` for native email confirmation.
   - `mobile://auth/callback?intent=recovery` for native password recovery.
   - The deployed web origin followed by `/auth/callback` when deploying web.
5. Reload the app and select Continue with Google. Complete consent and verify
   that the app returns to its authenticated screens. Test cancellation too.

Native OAuth requires a development or production build with the configured
`mobile` scheme. Use the web preview for local testing rather than relying on
Expo Go for OAuth callbacks. Existing email verification and password recovery
remain available. PKCE callbacks must finish on the same device/browser that
started the flow.

Google authenticates the client; access to projects still depends on the
project assignment and Supabase RLS policies.

## Installed APK opens localhost after Google sign-in

Native callbacks are explicitly set to mobile://auth/callback, matching the
registered app scheme. Google callbacks omit the optional intent query parameter
so the redirect matches the exact allow-list entry. Web callbacks still use the
current web origin. Never use a localhost callback for an installed APK.

The hosted Supabase Redirect URLs must contain the three exact mobile URLs above.
An unaccepted redirect can fall back to the configured Site URL (often localhost).
Changing this local document does not update hosted Auth settings. Preserve other
clients' redirect URLs. Rebuild and install the updated APK after code changes.

References:
- https://supabase.com/docs/guides/auth/social-sign-in/auth-google
- https://supabase.com/docs/guides/auth/native-mobile-deep-linking
