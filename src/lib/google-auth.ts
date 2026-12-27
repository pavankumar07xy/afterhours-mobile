import { Platform } from "react-native";
import * as WebBrowser from "expo-web-browser";
import { getAuthRedirectUrl, parseAuthLink } from "./auth-links";
import { supabase } from "./supabase";

let callbackUrl = "";
let callbackResult: Promise<boolean> | null = null;

export function completeAuthLink(url: string): Promise<boolean> {
  if (callbackUrl === url && callbackResult) return callbackResult;
  callbackUrl = url;
  callbackResult = (async () => {
    if (!supabase) throw new Error("Sign-in is unavailable. Please try again later.");
    const params = parseAuthLink(url);
    if (params.error) throw new Error(params.error);
    if (params.code) {
      const { error } = await supabase.auth.exchangeCodeForSession(params.code);
      if (error) throw error;
    } else if (params.accessToken && params.refreshToken &&
      (params.intent === "google" || ["signup", "recovery"].includes(params.type ?? ""))) {
      const { error } = await supabase.auth.setSession({
        access_token: params.accessToken, refresh_token: params.refreshToken,
      });
      if (error) throw error;
    } else {
      throw new Error("Sign-in link is missing or expired. Return to login and try again.");
    }
    return params.type === "recovery" || params.intent === "recovery";
  })();
  return callbackResult;
}

export async function signInWithGoogle() {
  if (!supabase) throw new Error("Sign-in is unavailable. Please try again later.");
  const redirectTo = getAuthRedirectUrl("google");
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo, skipBrowserRedirect: true, queryParams: { prompt: "select_account" } },
  });
  if (error) throw error;
  if (!data.url) throw new Error("Unable to start Google sign-in.");
  if (Platform.OS === "web") {
    window.location.assign(data.url);
    return;
  }
  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type === "success") await completeAuthLink(result.url);
}
