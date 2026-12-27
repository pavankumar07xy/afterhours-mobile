import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { RealtimeChannel } from "@supabase/supabase-js";

import { supabase } from "../../lib/supabase";
import {
  type AppNotification,
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../../lib/notifications";

type Filter = "all" | "unread";

const icons: Record<
  AppNotification["type"],
  keyof typeof Ionicons.glyphMap
> = {
  message: "chatbubble-outline",
  project: "folder-open-outline",
  milestone: "checkmark-circle-outline",
  deliverable: "document-attach-outline",
};

export default function NotificationsScreen() {
  const insets = useSafeAreaInsets();
  const loadRequestRef = useRef(0);
  const authUserIdRef = useRef<string | null>(null);
  const authInitializedRef = useRef(false);
  const [items, setItems] = useState<AppNotification[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const requestId = ++loadRequestRef.current;
    setError("");

    try {
      const notifications = await fetchNotifications();
      if (requestId === loadRequestRef.current) setItems(notifications);
    } catch (reason: unknown) {
      if (requestId === loadRequestRef.current) {
        setError(
          reason instanceof Error
            ? reason.message
            : "Unable to load notifications.",
        );
      }
    } finally {
      if (requestId === loadRequestRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      void load();
    }, [load]),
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
      setUserId(nextUserId);

      if (changed) {
        loadRequestRef.current += 1;
        setItems([]);
        setError("");
        setLoading(Boolean(nextUserId));
        setRefreshing(false);
      }
    });

    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const client = supabase;
    if (!client || !userId) return;

    let active = true;
    const channel: RealtimeChannel = client
      .channel(`notifications-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        () => void load(),
      )
      .subscribe((status) => {
        if (active && status === "SUBSCRIBED") {
          void load();
        } else if (
          active &&
          (status === "CHANNEL_ERROR" || status === "TIMED_OUT")
        ) {
          setError("Live notifications unavailable. Pull to refresh.");
        }
      });

    return () => {
      active = false;
      void client.removeChannel(channel);
    };
  }, [load, userId]);

  const openNotification = async (item: AppNotification) => {
    try {
      if (!item.is_read) {
        await markNotificationRead(item.id);
        setItems((previous) =>
          previous.map((notification) =>
            notification.id === item.id
              ? { ...notification, is_read: true }
              : notification,
          ),
        );
      }

      if (item.project_id) {
        if (item.type === "message") {
          router.push({
            pathname: "/client-project/chat/[id]",
            params: { id: item.project_id },
          });
        } else {
          router.push({
            pathname: "/client-project/[id]",
            params: { id: item.project_id },
          });
        }
      }
    } catch (reason: unknown) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Unable to open notification.",
      );
    }
  };

  const markAll = async () => {
    setError("");

    try {
      await markAllNotificationsRead();
      setItems((previous) =>
        previous.map((notification) => ({
          ...notification,
          is_read: true,
        })),
      );
    } catch (reason: unknown) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Could not mark notifications as read.",
      );
    }
  };

  const unread = items.filter((item) => !item.is_read).length;
  const visible = useMemo(
    () =>
      filter === "unread"
        ? items.filter((item) => !item.is_read)
        : items,
    [filter, items],
  );

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.header,
          { paddingTop: insets.top + 15 },
        ]}
      >
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={styles.back}
        >
          <Ionicons name="arrow-back" size={23} color="#FFFFFF" />
        </Pressable>

        <Text style={styles.heading}>Notifications.</Text>
        <Text style={styles.subtitle}>
          {unread} unread update{unread === 1 ? "" : "s"}
        </Text>

        <View style={styles.actions}>
          {(["all", "unread"] as const).map((value) => (
            <Pressable
              key={value}
              onPress={() => setFilter(value)}
              style={[
                styles.filter,
                filter === value && styles.activeFilter,
              ]}
              accessibilityRole="button"
              accessibilityState={{ selected: filter === value }}
            >
              <Text style={styles.filterText}>
                {value === "all" ? "All" : "Unread"}
              </Text>
            </Pressable>
          ))}

          <Pressable
            onPress={() => void markAll()}
            disabled={unread === 0}
            accessibilityRole="button"
            accessibilityState={{ disabled: unread === 0 }}
          >
            <Text
              style={[
                styles.markAll,
                unread === 0 && styles.disabledText,
              ]}
            >
              Mark all read
            </Text>
          </Pressable>
        </View>
      </View>

      {error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}

      {loading ? (
        <ActivityIndicator
          color="#FF0033"
          size="large"
          style={styles.loading}
        />
      ) : (
        <FlatList
          data={visible}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: insets.bottom + 30 },
            visible.length === 0 && styles.emptyList,
          ]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                void load();
              }}
              tintColor="#FF0033"
            />
          }
          renderItem={({ item }) => (
            <Pressable
              style={[
                styles.card,
                !item.is_read && styles.unreadCard,
              ]}
              onPress={() => void openNotification(item)}
              accessibilityRole="button"
              accessibilityLabel={`${item.title}. ${item.body}${item.is_read ? "" : ". Unread"}`}
            >
              <View style={styles.iconBox}>
                <Ionicons
                  name={icons[item.type]}
                  color="#FF0033"
                  size={23}
                />
              </View>

              <View style={styles.cardContent}>
                <Text style={styles.title}>{item.title}</Text>
                <Text style={styles.body}>{item.body}</Text>
                <Text style={styles.date}>
                  {new Date(item.created_at).toLocaleString()}
                </Text>
              </View>

              {!item.is_read && <View style={styles.dot} />}
            </Pressable>
          )}
          ListEmptyComponent={
            <Text style={styles.empty}>
              {filter === "unread"
                ? "You’re all caught up."
                : "No notifications yet."}
            </Text>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "transparent" },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#333333",
    gap: 12,
  },
  back: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#222222",
    alignItems: "center",
    justifyContent: "center",
  },
  heading: {
    color: "#FFFFFF",
    fontSize: 32,
    fontWeight: "900",
  },
  subtitle: { color: "#AAAAAA", fontSize: 13 },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginTop: 12,
  },
  filter: {
    backgroundColor: "#252525",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 25,
  },
  activeFilter: { backgroundColor: "#FF0033" },
  filterText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  markAll: {
    color: "#FF8198",
    fontSize: 12,
    fontWeight: "700",
    marginLeft: 7,
  },
  disabledText: { color: "#777777" },
  loading: { marginTop: 50 },
  list: { padding: 18 },
  emptyList: { flexGrow: 1 },
  card: {
    backgroundColor: "#191919",
    padding: 16,
    borderRadius: 18,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  unreadCard: { borderWidth: 1, borderColor: "#54212C" },
  iconBox: {
    backgroundColor: "#302027",
    borderRadius: 13,
    padding: 12,
    alignSelf: "flex-start",
  },
  cardContent: { flex: 1 },
  title: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
  },
  body: {
    color: "#AAAAAA",
    fontSize: 12,
    lineHeight: 20,
    marginTop: 6,
  },
  date: {
    color: "#777777",
    fontSize: 10,
    marginTop: 9,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#FF0033",
    marginTop: 6,
  },
  empty: {
    color: "#AAAAAA",
    textAlign: "center",
    marginTop: 60,
  },
  error: {
    color: "#FF8198",
    fontSize: 12,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
});
