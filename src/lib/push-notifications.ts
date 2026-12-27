import { Platform } from "react-native";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import Constants from "expo-constants";
import { supabase } from "./supabase";

function getEasProjectId() {
  return (
    Constants.easConfig?.projectId ??
    Constants.expoConfig?.extra?.eas?.projectId
  );
}

export async function registerForPushNotifications(): Promise<string> {
  if (!supabase) throw new Error("Supabase is not configured.");

  if (!Device.isDevice) {
    throw new Error("Use a physical device for push notifications.");
  }

  if (Platform.OS !== "android" && Platform.OS !== "ios") {
    throw new Error("Push notifications require Android or iOS.");
  }

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("project-updates", {
      name: "Project Updates",
      importance: AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
    });
  }

  const current = await Notifications.getPermissionsAsync();
  let status = current.status;

  if (status !== "granted") {
    const requested = await Notifications.requestPermissionsAsync();
    status = requested.status;
  }

  if (status !== "granted") {
    throw new Error("Notification permission was not granted.");
  }

  const projectId = getEasProjectId();
  if (!projectId) throw new Error("EAS project ID is missing.");

  const tokenResult = await Notifications.getExpoPushTokenAsync({
    projectId,
  });

  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!auth.user) throw new Error("Please sign in.");

  const { data: existingToken, error: lookupError } = await supabase
    .from("push_tokens")
    .select("token")
    .eq("token", tokenResult.data)
    .maybeSingle();

  if (lookupError) throw lookupError;

  if (existingToken) {
    const { error } = await supabase
      .from("push_tokens")
      .update({ updated_at: new Date().toISOString() })
      .eq("token", tokenResult.data)
      .eq("user_id", auth.user.id);

    if (error) throw error;
  } else {
    const { error } = await supabase.from("push_tokens").insert({
      token: tokenResult.data,
      user_id: auth.user.id,
      platform: Platform.OS,
    });

    if (error) throw error;
  }

  return tokenResult.data;
}

export async function unregisterPushNotifications(): Promise<void> {
  if (!supabase) return;
  if (Platform.OS !== "android" && Platform.OS !== "ios") return;

  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!auth.user) return;

  const projectId = getEasProjectId();
  if (!projectId) throw new Error("EAS project ID is missing.");

  const tokenResult = await Notifications.getExpoPushTokenAsync({
    projectId,
  });

  const { error } = await supabase
    .from("push_tokens")
    .delete()
    .eq("token", tokenResult.data)
    .eq("user_id", auth.user.id);

  if (error) throw error;
}

export async function signOutWithPushCleanup(): Promise<void> {
  if (!supabase) {
    throw new Error("Supabase is not configured.");
  }

  try {
    await unregisterPushNotifications();
  } catch (error) {
    console.error("Push token cleanup failed:", error);
    throw new Error(
      "Could not unregister this device. Check your connection and retry sign-out.",
    );
  }

  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}
