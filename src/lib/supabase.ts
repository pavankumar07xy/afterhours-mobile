import { createClient } from "@supabase/supabase-js";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { AppState, Platform } from "react-native";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

const webStorage = {
  getItem: async (storageKey: string) =>
    typeof window === "undefined" ? null : window.localStorage.getItem(storageKey),
  setItem: async (storageKey: string, value: string) => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(storageKey, value);
    }
  },
  removeItem: async (storageKey: string) => {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(storageKey);
    }
  },
};

export const isSupabaseConfigured =
  url.startsWith("https://") && key.length > 0;

export const supabase = isSupabaseConfigured
  ? createClient(url, key, {
      auth: {
        storage: Platform.OS === "web" ? webStorage : AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
        flowType: "pkce",
      },
    })
  : null;

if (Platform.OS !== "web" && supabase) {
  AppState.addEventListener("change", (state) => {
    if (state === "active") {
      supabase?.auth.startAutoRefresh();
    } else {
      supabase?.auth.stopAutoRefresh();
    }
  });
}
