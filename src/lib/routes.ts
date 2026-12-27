import type { Href } from "expo-router";

// Use canonical index URLs. Generated route types can include explicit /index
// suffixes while Metro and Expo export regenerate them in the shared workspace.
export const APP_HOME = "/(tabs)" as Href;
export const NOTIFICATIONS = "/notifications" as Href;
