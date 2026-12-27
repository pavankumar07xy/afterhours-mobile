import { Platform } from 'react-native';

/** Avoid native entering transforms on Android scroll content and retained tabs. */
export function getEntranceAnimation<T>(animation: T): T | undefined {
  return Platform.OS === 'android' ? undefined : animation;
}
