import * as Linking from 'expo-linking';
import { Platform } from 'react-native';

// Keep this in sync with expo.scheme in app.json. Native auth must return to
// the installed app, regardless of a development server URL in the manifest.
const NATIVE_AUTH_CALLBACK = 'mobile://auth/callback';

export function getAuthRedirectUrl(intent: 'signup' | 'recovery' | 'google') {
  if (Platform.OS !== 'web') {
    return intent === 'google'
      ? NATIVE_AUTH_CALLBACK
      : `${NATIVE_AUTH_CALLBACK}?intent=${intent}`;
  }
  return Linking.createURL('auth/callback', { queryParams: { intent } });
}

export function parseAuthLink(url: string) {
  const query = url.split('?')[1]?.split('#')[0] ?? '';
  const params = new URLSearchParams(query);
  new URLSearchParams(url.split('#')[1] ?? '').forEach((value, key) => params.set(key, value));
  return {
    type: params.get('type'),
    intent: params.get('intent'),
    code: params.get('code'),
    accessToken: params.get('access_token'),
    refreshToken: params.get('refresh_token'),
    error: params.get('error_description') ?? params.get('error'),
  };
}
