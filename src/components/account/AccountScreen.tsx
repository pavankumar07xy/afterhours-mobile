import { getEntranceAnimation } from '../../lib/entrance-animation';
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router, type Href } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { User } from "@supabase/supabase-js";
import Animated, { FadeInDown, FadeInUp } from "react-native-reanimated";

import { isSupabaseConfigured, supabase } from "../../lib/supabase";
import { getAuthRedirectUrl } from "../../lib/auth-links";
import { fetchClientProjects } from "../../lib/client-projects";
import { signInWithGoogle } from "../../lib/google-auth";
import {
  registerForPushNotifications,
  signOutWithPushCleanup,
} from "../../lib/push-notifications";
import NotificationBell from "../notifications/NotificationBell";

const RED = "#FF0033";

const SURFACE = "#191919";
const MUTED = "#AAAAAA";

type Enquiry = {
  id: string;
  service: string;
  status: string;
  created_at: string;
  project_description: string;
};

function getErrorMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }
  return "An unexpected error occurred.";
}

export default function AccountScreen() {
  const insets = useSafeAreaInsets();
  const [user, setUser] = useState<User | null>(null);
  const [initializing, setInitializing] = useState(isSupabaseConfigured);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [profileName, setProfileName] = useState("");
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [projectCount, setProjectCount] = useState(0);
  const [accountError, setAccountError] = useState("");
  const [notice, setNotice] = useState("");
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const notify = (title: string, message: string) => setNotice(`${title}. ${message}`);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const loadAccount = useCallback(async (currentUser: User) => {
    if (!supabase) return;

    const metadataName =
      typeof currentUser.user_metadata?.full_name === "string"
        ? currentUser.user_metadata.full_name
        : "";
    setProfileName(metadataName);

    const [profileResult, enquiryResult] = await Promise.all([
      supabase
        .from("profiles")
        .select("full_name")
        .eq("id", currentUser.id)
        .maybeSingle(),
      supabase
        .from("project_enquiries")
        .select("id, service, status, created_at, project_description")
        .eq("user_id", currentUser.id)
        .order("created_at", { ascending: false }),
    ]);

    setProfileName(
      profileResult.data?.full_name || metadataName
    );

    const errors = [profileResult.error, enquiryResult.error].filter(
      (error): error is NonNullable<typeof error> => error !== null
    );
    if (errors.length > 0) {
      setAccountError(
        `Unable to fully load your account: ${errors
          .map((error) => error.message)
          .join(" ")}`
      );
    } else {
      setAccountError("");
    }

    if (!enquiryResult.error) {
      setEnquiries(enquiryResult.data ?? []);
    }

    try {
      const clientProjects = await fetchClientProjects();
      setProjectCount(clientProjects.length);
    } catch (error: unknown) {
      console.error("Unable to load project count:", error);
      setProjectCount(0);
    }
  }, []);

  useEffect(() => {
    if (!supabase) return;

    let mounted = true;
    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (!mounted) return;
        const nextUser = session?.user ?? null;
        setUser(nextUser);
        setInitializing(false);
        if (!nextUser) {
          setEnquiries([]);
          setProjectCount(0);
          setProfileName("");
          setAccountError("");
        } else {
          void Promise.resolve()
            .then(() => loadAccount(nextUser))
            .catch((error: unknown) => {
              if (mounted) {
                setAccountError(
                  `Unable to load your account: ${getErrorMessage(error)}`
                );
              }
            });
        }
      }
    );

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [loadAccount]);

  const authenticate = async () => {
    if (!supabase || busy) return;
    setNotice('');

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      notify("Invalid email", "Enter a valid email address.");
      return;
    }
    if (!password || (mode === "signup" && password.length < 8)) {
      notify("Invalid password", mode === "signup" ? "Use at least 8 characters." : "Enter your password.");
      return;
    }
    if (mode === "signup" && name.trim().length < 2) {
      notify("Name required", "Enter your full name.");
      return;
    }

    setBusy(true);
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim().toLowerCase(),
          password,
          options: {
            data: { full_name: name.trim() },
            emailRedirectTo: getAuthRedirectUrl('signup'),
          },
        });
        if (error) throw error;

        if (data.session && data.user) {
          const { error: profileError } = await supabase
            .from("profiles")
            .upsert({ id: data.user.id, full_name: name.trim() });
          if (profileError) throw profileError;
        } else {
          setNeedsConfirmation(true);
          setResendCooldown(60);
          notify(
            "Check your email",
            "If registration was accepted, follow the verification link before signing in."
          );
          setMode("login");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password,
        });
        if (error) throw error;
      }
      setPassword("");
    } catch (error: unknown) {
      if (typeof error === "object" && error !== null && "code" in error && error.code === "email_not_confirmed") {
        setNeedsConfirmation(true);
        notify("Verify your email", "Open the confirmation email and select Confirm your email before signing in. Check Spam too, or resend it below.");
      } else {
        notify("Authentication failed", getErrorMessage(error));
      }
    } finally {
      setBusy(false);
    }
  };

  const resendConfirmation = async () => {
    if (!supabase || busy || resendCooldown > 0) return;
    const address = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
      notify("Email required", "Enter your email address first.");
      return;
    }
    setBusy(true);
    setResendCooldown(60);
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: address,
        options: { emailRedirectTo: getAuthRedirectUrl("signup") },
      });
      if (error) throw error;
      notify("Check your email", "If this account needs verification, a confirmation link has been sent. Check your inbox and Spam, then return to sign in.");
    } catch (error: unknown) {
      notify("Unable to resend confirmation", getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const resetPassword = async () => {
    if (!supabase || busy) return;
    setNotice('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      notify("Email required", "Enter your email address first.");
      return;
    }

    setBusy(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim().toLowerCase(),
        { redirectTo: getAuthRedirectUrl('recovery') }
      );
      if (error) throw error;
      notify(
        "Check your email",
        "If an account exists, open the link in your email to choose a new password."
      );
    } catch (error: unknown) {
      notify("Unable to send", getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const saveProfile = async () => {
    if (!supabase || !user || busy) return;
    setNotice('');

    const trimmed = profileName.trim();
    if (trimmed.length < 2 || trimmed.length > 150) {
      notify("Invalid name", "Enter a name between 2 and 150 characters.");
      return;
    }

    setBusy(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .upsert({ id: user.id, full_name: trimmed });
      if (error) throw error;
      notify("Profile updated", "Your name has been saved.");
    } catch (error: unknown) {
      notify("Unable to save", getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const signOut = async () => {
    if (!supabase || busy) return;
    setNotice('');

    setBusy(true);
    try {
      try {
        await signOutWithPushCleanup();
      } catch (error: unknown) {
        const cleanupError = getErrorMessage(error);
        const signOutAnyway = await new Promise<boolean>((resolve) => {
          Alert.alert(
            "Push token cleanup failed",
            `${cleanupError} You can retry later, or sign out now. If cleanup is skipped, this device may remain registered for push notifications.`,
            [
              {
                text: "Retry later",
                style: "cancel",
                onPress: () => resolve(false),
              },
              {
                text: "Sign out anyway",
                style: "destructive",
                onPress: () => resolve(true),
              },
            ],
            {
              cancelable: true,
              onDismiss: () => resolve(false),
            },
          );
        });
        if (!signOutAnyway) return;

        const { error: signOutError } = await supabase.auth.signOut();
        if (signOutError) throw signOutError;
      }
    } catch (error: unknown) {
      notify("Sign out failed", getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const refresh = async () => {
    if (!user || refreshing) return;
    setRefreshing(true);
    try {
      await loadAccount(user);
    } catch (error: unknown) {
      setAccountError(`Unable to refresh your account: ${getErrorMessage(error)}`);
    } finally {
      setRefreshing(false);
    }
  };

  if (initializing) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={RED} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={
          user ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={refresh}
              tintColor={RED}
            />
          ) : undefined
        }
        contentContainerStyle={{
          paddingTop: insets.top + 18,
          paddingBottom: insets.bottom + 70,
        }}
      >
        <Animated.View entering={getEntranceAnimation(FadeInDown.duration(550))} style={styles.header}>
          <Text style={styles.eyebrow}>AFTER HOURS / CLIENT PORTAL</Text>
          <Text style={styles.heading}>
            Your <Text style={styles.red}>Space.</Text>
          </Text>
          <Text style={styles.subtitle}>Your projects. Your creative journey.</Text>
        </Animated.View>

        {notice ? (
          <View style={styles.errorPanel} accessibilityRole="alert">
            <Text style={styles.muted}>{notice}</Text>
          </View>
        ) : null}

        {accountError ? (
          <View style={styles.errorPanel} accessibilityRole="alert">
            <Text style={styles.errorText}>{accountError}</Text>
          </View>
        ) : null}

        {!isSupabaseConfigured ? (
          <View style={styles.panel}>
            <Text style={styles.panelTitle}>Connection required</Text>
            <Text style={styles.muted}>Configure Supabase in your .env file first.</Text>
          </View>
        ) : !user ? (
          <>
            <View style={styles.hero}>
              <Ionicons name="sparkles-outline" size={28} color="#FFFFFF" />
              <Text style={styles.heroTitle}>Great things start here.</Text>
              <Text style={styles.heroText}>
                Your private space to stay connected with After Hours.
              </Text>
            </View>

            <Animated.View entering={getEntranceAnimation(FadeInUp.duration(550))} style={styles.panel}>
              <Text style={styles.panelTitle}>
                {mode === "login" ? "Welcome back." : "Create your account."}
              </Text>

              <Pressable
                style={[styles.outlineButton, busy && styles.disabledButton]}
                disabled={busy}
                accessibilityRole="button"
                accessibilityLabel="Continue with Google"
                accessibilityState={{ disabled: busy, busy }}
                onPress={async () => {
                  if (busy) return;
                  setBusy(true);
                  setNotice("");
                  try {
                    await signInWithGoogle();
                  } catch (error: unknown) {
                    notify("Google sign-in failed", getErrorMessage(error));
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                <Ionicons name="logo-google" size={20} color="#FFFFFF" />
                <Text style={styles.primaryText}>CONTINUE WITH GOOGLE</Text>
              </Pressable>
              <Text style={styles.muted}>Or use your email and password</Text>

              {mode === "signup" ? (
                <>
                  <Text style={styles.label}>Full name</Text>
                  <TextInput
                    style={styles.input}
                    value={name}
                    onChangeText={setName}
                    placeholder="Your full name"
                    placeholderTextColor="#777777"
                    autoComplete="name"
                    textContentType="name"
                    maxLength={150}
                  />
                </>
              ) : null}

              <Text style={styles.label}>Email address</Text>
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={(value) => {
                  setEmail(value);
                  setNeedsConfirmation(false);
                  setNotice("");
                }}
                editable={!busy}
                placeholder="you@example.com"
                placeholderTextColor="#777777"
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                textContentType="emailAddress"
              />

              <Text style={styles.label}>Password</Text>
              <TextInput
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                placeholder="Minimum 8 characters"
                placeholderTextColor="#777777"
                secureTextEntry
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                textContentType={mode === "signup" ? "newPassword" : "password"}
              />

              <Pressable
                style={[styles.primaryButton, busy && styles.disabledButton]}
                onPress={authenticate}
                disabled={busy}
                accessibilityRole="button"
                accessibilityState={{ busy, disabled: busy }}
              >
                {busy ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <>
                    <Text style={styles.primaryText}>
                      {mode === "login" ? "SIGN IN" : "CREATE ACCOUNT"}
                    </Text>
                    <Ionicons name="arrow-forward" size={20} color="#FFFFFF" />
                  </>
                )}
              </Pressable>

              {mode === "login" ? (
                <>
                {needsConfirmation ? (
                  <Pressable
                    onPress={resendConfirmation}
                    disabled={busy || resendCooldown > 0}
                    accessibilityRole="button"
                    accessibilityState={{ disabled: busy || resendCooldown > 0 }}
                  >
                    <Text style={styles.textLink}>
                      {resendCooldown > 0 ? `Resend confirmation in ${resendCooldown}s` : "Resend confirmation email"}
                    </Text>
                  </Pressable>
                ) : null}
                <Pressable onPress={resetPassword} accessibilityRole="button">
                  <Text style={styles.textLink}>Forgot password?</Text>
                </Pressable>
                </>
              ) : null}

              <Pressable
                onPress={() => setMode(mode === "login" ? "signup" : "login")}
                accessibilityRole="button"
              >
                <Text style={styles.switchText}>
                  {mode === "login"
                    ? "New here? Create an account"
                    : "Already have an account? Sign in"}
                </Text>
              </Pressable>
            </Animated.View>
          </>
        ) : (
          <>
            <Animated.View entering={getEntranceAnimation(FadeInUp.duration(500))} style={styles.profileHero}>
              <View style={styles.profileHeroTop}>
                <View style={styles.avatar}>
                  <Ionicons name="person-outline" size={30} color="#FFFFFF" />
                </View>
                <NotificationBell />
              </View>
              <Text style={styles.profileGreeting}>Welcome back</Text>
              <Text style={styles.profileTitle}>
                {profileName || "After Hours Client"}
              </Text>
              <Text style={styles.profileEmail}>{user.email}</Text>
            </Animated.View>

            <View style={styles.statsRow}>
              <View style={styles.statCard}>
                <Ionicons name="document-text-outline" size={24} color={RED} />
                <Text style={styles.statNumber}>{enquiries.length}</Text>
                <Text style={styles.muted}>My Enquiries</Text>
              </View>
              <View style={styles.statCard}>
                <Ionicons name="folder-outline" size={24} color={RED} />
                <Text style={styles.statNumber}>{projectCount}</Text>
                <Text style={styles.muted}>My Projects</Text>
              </View>
            </View>

            <Pressable
              onPress={async () => {
                try {
                  await registerForPushNotifications();
                  Alert.alert(
                    "Notifications enabled",
                    "You'll receive project updates on this device.",
                  );
                } catch (error) {
                  Alert.alert(
                    "Notifications unavailable",
                    error instanceof Error ? error.message : "Please try again.",
                  );
                }
              }}
              style={{
                backgroundColor: "#242424",
                borderRadius: 15,
                padding: 18,
                marginVertical: 12,
              }}
              accessibilityRole="button"
            >
              <Text style={{ color: "#FFFFFF", fontWeight: "800" }}>
                Enable Push Notifications
              </Text>
            </Pressable>

            <View style={styles.panel}>
              <Text style={styles.panelTitle}>My Enquiries</Text>
              {enquiries.length === 0 ? (
                <Text style={styles.muted}>
                  No linked enquiries yet. Enquiries submitted while signed in will
                  appear here.
                </Text>
              ) : (
                enquiries.map((item) => (
                  <View key={item.id} style={styles.enquiry}>
                    <View style={styles.enquiryHeader}>
                      <Text style={styles.enquiryTitle}>{item.service}</Text>
                      <Text style={styles.status}>
                        {item.status.replace(/_/g, " ")}
                      </Text>
                    </View>
                    <Text style={styles.muted} numberOfLines={2}>
                      {item.project_description}
                    </Text>
                    <Text style={styles.date}>
                      {new Date(item.created_at).toLocaleDateString()}
                    </Text>
                  </View>
                ))
              )}

              <Pressable
                style={styles.outlineButton}
                onPress={() => router.push("/(tabs)/book")}
                accessibilityRole="button"
              >
                <Text style={styles.outlineText}>NEW PROJECT ENQUIRY</Text>
                <Ionicons name="arrow-forward" color={RED} size={18} />
              </Pressable>
            </View>

            <View style={styles.panel}>
              <Text style={styles.panelTitle}>My Profile</Text>
              <Text style={styles.label}>Full name</Text>
              <TextInput
                style={styles.input}
                value={profileName}
                onChangeText={setProfileName}
                placeholder="Your full name"
                placeholderTextColor="#777777"
                maxLength={150}
                textContentType="name"
              />
              <Pressable
                style={[styles.primaryButton, busy && styles.disabledButton]}
                onPress={saveProfile}
                disabled={busy}
                accessibilityRole="button"
                accessibilityState={{ busy, disabled: busy }}
              >
                {busy ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <>
                    <Text style={styles.primaryText}>SAVE PROFILE</Text>
                    <Ionicons name="checkmark" color="#FFFFFF" size={20} />
                  </>
                )}
              </Pressable>
            </View>

            <Pressable
              style={styles.panel}
              onPress={() => router.push("/client-project" as Href)}
              accessibilityRole="button"
              accessibilityLabel="Open My Projects"
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.panelTitle}>My Projects</Text>
                  <Text style={styles.muted}>
                    Track your project progress and updates.
                  </Text>
                </View>
                <Ionicons
                  name="arrow-forward-circle"
                  size={28}
                  color="#FF0033"
                />
              </View>
            </Pressable>

            <Pressable
              style={styles.signOut}
              onPress={signOut}
              disabled={busy}
              accessibilityRole="button"
              accessibilityState={{ disabled: busy }}
            >
              <Ionicons name="log-out-outline" size={20} color="#FF647F" />
              <Text style={styles.signOutText}>Sign Out</Text>
            </Pressable>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "transparent" },
  center: {
    flex: 1,
    backgroundColor: "transparent",
    justifyContent: "center",
    alignItems: "center",
  },
  header: { paddingHorizontal: 20, paddingBottom: 25 },
  eyebrow: {
    color: RED,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.4,
  },
  heading: {
    color: "#FFFFFF",
    fontSize: 37,
    fontWeight: "900",
    marginTop: 13,
  },
  red: { color: RED },
  subtitle: { color: MUTED, fontSize: 14, marginTop: 9 },
  hero: {
    marginHorizontal: 18,
    backgroundColor: "#C90030",
    borderRadius: 20,
    padding: 25,
    gap: 15,
  },
  heroTitle: {
    color: "#FFFFFF",
    fontSize: 27,
    fontWeight: "900",
    lineHeight: 35,
  },
  heroText: { color: "#FFE0E7", fontSize: 13, lineHeight: 21 },
  panel: {
    marginHorizontal: 18,
    marginTop: 20,
    padding: 20,
    backgroundColor: SURFACE,
    borderRadius: 19,
    gap: 12,
  },
  errorPanel: {
    marginHorizontal: 18,
    marginBottom: 14,
    padding: 14,
    backgroundColor: "#2B171B",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#62303A",
  },
  errorText: { color: "#FF8298", fontSize: 13, lineHeight: 19 },
  panelTitle: {
    color: "#FFFFFF",
    fontSize: 21,
    fontWeight: "800",
    marginBottom: 7,
  },
  label: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 8,
  },
  input: {
    backgroundColor: "#292929",
    borderWidth: 1,
    borderColor: "#404040",
    borderRadius: 12,
    minHeight: 53,
    paddingHorizontal: 15,
    color: "#FFFFFF",
    fontSize: 14,
  },
  primaryButton: {
    backgroundColor: RED,
    minHeight: 54,
    borderRadius: 12,
    paddingHorizontal: 16,
    marginTop: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  disabledButton: { opacity: 0.6 },
  primaryText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 1,
  },
  textLink: {
    color: "#FF647F",
    textAlign: "right",
    fontSize: 12,
    marginTop: 5,
  },
  switchText: {
    color: "#FFFFFF",
    textAlign: "center",
    fontSize: 13,
    marginTop: 13,
  },
  profileHero: {
    marginHorizontal: 18,
    backgroundColor: "#C90030",
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
    gap: 9,
  },
  profileHeroTop: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  avatar: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: "rgba(255,255,255,0.15)",
    justifyContent: "center",
    alignItems: "center",
  },
  profileGreeting: { color: "#FFE0E7", fontSize: 12 },
  profileTitle: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "900",
    textAlign: "center",
  },
  profileEmail: { color: "#FFE0E7", fontSize: 12 },
  statsRow: {
    marginHorizontal: 18,
    marginTop: 17,
    flexDirection: "row",
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: SURFACE,
    borderRadius: 16,
    padding: 18,
    gap: 10,
  },
  statNumber: { color: "#FFFFFF", fontSize: 27, fontWeight: "900" },
  muted: { color: MUTED, fontSize: 12, lineHeight: 20 },
  enquiry: {
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#444444",
    gap: 8,
  },
  enquiryHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
  },
  enquiryTitle: { color: "#FFFFFF", fontSize: 15, fontWeight: "800" },
  status: { color: "#FF647F", fontSize: 11, textTransform: "capitalize" },
  date: { color: "#777777", fontSize: 11 },
  outlineButton: {
    borderWidth: 1,
    borderColor: RED,
    borderRadius: 12,
    minHeight: 50,
    paddingHorizontal: 15,
    marginTop: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  outlineText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  signOut: {
    marginHorizontal: 18,
    marginTop: 22,
    padding: 18,
    backgroundColor: SURFACE,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  signOutText: { color: "#FF647F", fontSize: 14, fontWeight: "700" },
});
