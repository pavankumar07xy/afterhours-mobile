import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";

import { fetchUnreadNotificationCount } from "../../lib/notifications";
import { supabase } from "../../lib/supabase";
import { NOTIFICATIONS } from "../../lib/routes";

export default function NotificationBell() {
  const authUserIdRef = useRef<string | null>(null);
  const authInitializedRef = useRef(false);
  const activeUserIdRef = useRef<string | null>(null);
  const [count, setCount] = useState(0);
  const [userId, setUserId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const requestedUserId = activeUserIdRef.current;
    try {
      const unreadCount = await fetchUnreadNotificationCount();
      if (activeUserIdRef.current === requestedUserId) setCount(unreadCount);
    } catch (error: unknown) {
      if (activeUserIdRef.current === requestedUserId) {
        console.error("Unable to load unread notifications:", error);
        setCount(0);
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  useEffect(() => {
    const client = supabase;
    if (!client) return;

    const { data } = client.auth.onAuthStateChange((_event, session) => {
      const nextUserId = session?.user.id ?? null;
      const changed =
        authInitializedRef.current && nextUserId !== authUserIdRef.current;
      authInitializedRef.current = true;
      authUserIdRef.current = nextUserId;
      activeUserIdRef.current = nextUserId;
      setUserId(nextUserId);
      if (changed) setCount(0);
    });

    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const client = supabase;
    if (!client || !userId) return;

    const channel = client
      .channel(`bell-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        () => void refresh(),
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          void refresh();
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.error("Unable to subscribe to notifications:", status);
        }
      });

    return () => {
      void client.removeChannel(channel);
    };
  }, [refresh, userId]);

  return (
    <Pressable
      onPress={() => router.push(NOTIFICATIONS)}
      style={styles.button}
      accessibilityRole="button"
      accessibilityLabel={`${count} unread notifications`}
    >
      <Ionicons name="notifications-outline" color="#FFFFFF" size={24} />

      {count > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>
            {count > 99 ? "99+" : count}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#242424",
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    position: "absolute",
    right: -5,
    top: -5,
    backgroundColor: "#FF0033",
    borderRadius: 15,
    minWidth: 21,
    paddingHorizontal: 4,
    paddingVertical: 3,
    alignItems: "center",
  },
  badgeText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "800",
  },
});
