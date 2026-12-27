import { DarkTheme, Stack, ThemeProvider } from "expo-router";
import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";
import * as SplashScreen from "expo-splash-screen";
import { StyleSheet, View } from "react-native";
import PushNavigation from "../components/notifications/PushNavigation";
import ScreenBackdrop from "../components/ScreenBackdrop";

SplashScreen.preventAutoHideAsync();

const appTheme = { ...DarkTheme, colors: { ...DarkTheme.colors, background: "#080808" } };

export default function RootLayout() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(!supabase);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    let receivedAuthEvent = false;
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      receivedAuthEvent = true;
      setSession(nextSession);
      setReady(true);
    });
    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active || receivedAuthEvent) return;
      setSession(error ? null : data.session);
      setReady(true);
    }).catch(() => {
      if (active && !receivedAuthEvent) setReady(true);
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  if (!ready) return null;

  return (
    <ThemeProvider value={appTheme}>
      <View style={styles.container} onLayout={() => SplashScreen.hide()}>
        <>
          <PushNavigation session={session} />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: "#080808" } }}
            screenLayout={({ children, route }) => route.name === "(tabs)"
              ? <View style={styles.container}>{children}</View>
              : <ScreenBackdrop>{children}</ScreenBackdrop>}>
            <Stack.Protected guard={!session}>
              <Stack.Screen name="login" />
            </Stack.Protected>
            <Stack.Screen name="auth/callback" />
            <Stack.Protected guard={!!session}>
              <Stack.Screen name="index" />
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="service/[id]" />
              <Stack.Screen name="project/[id]" />
              <Stack.Screen name="client-project/index" />
              <Stack.Screen name="client-project/[id]" />
              <Stack.Screen name="client-project/chat/[id]" />
              <Stack.Screen name="notifications/index" />
            </Stack.Protected>
          </Stack>
        </>
      </View>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#080808",
  },
});
