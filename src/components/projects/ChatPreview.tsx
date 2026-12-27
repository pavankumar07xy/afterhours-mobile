import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import {
  fetchProjectChatPreview,
  getUnreadCount,
  type ProjectMessage,
  subscribeToProjectMessages,
} from "../../lib/project-chat";
import { supabase } from "../../lib/supabase";

type Props = {
  projectId: string;
};

function formatTime(value: string) {
  return new Date(value).toLocaleString();
}

export default function ChatPreview({ projectId }: Props) {
  const authUserIdRef = useRef<string | null>(null);
  const authInitializedRef = useRef(false);
  const [message, setMessage] = useState<ProjectMessage | null>(null);
  const [unread, setUnread] = useState(0);
  const [userId, setUserId] = useState("");
  const [authUserId, setAuthUserId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const refreshUnread = useCallback(async () => {
    const requestedUserId = authUserIdRef.current;
    try {
      const count = await getUnreadCount(projectId);
      if (authUserIdRef.current === requestedUserId) setUnread(count);
    } catch (reason: unknown) {
      if (authUserIdRef.current === requestedUserId) {
        setError(
          reason instanceof Error
            ? reason.message
            : "Unable to load unread messages.",
        );
      }
    }
  }, [projectId]);

  useFocusEffect(
    useCallback(() => {
      if (!authUserId) return;

      let active = true;
      const refresh = async () => {
        try {
          const latest = await fetchProjectChatPreview(projectId);
          if (active) {
            setMessage(latest);
            setUserId(authUserId);
            setError("");
          }
        } catch (reason: unknown) {
          if (active) {
            setError(
              reason instanceof Error
                ? reason.message
                : "Unable to load project chat.",
            );
          }
        }
      };

      void refresh();
      void refreshUnread();
      return () => {
        active = false;
      };
    }, [authUserId, projectId, refreshUnread]),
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
      setAuthUserId(nextUserId);
      if (changed) {
        setMessage(null);
        setUserId("");
        setUnread(0);
      }
    });

    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!authUserId) return;

    let active = true;
    const channel = subscribeToProjectMessages(projectId, authUserId, (incoming) => {
      if (!active) return;
      setMessage((current) =>
        !current || incoming.created_at >= current.created_at
          ? incoming
          : current,
      );
      void refreshUnread();
    }, (status) => {
      if (
        active &&
        (status === "CHANNEL_ERROR" || status === "TIMED_OUT")
      ) {
        setError("Live chat preview unavailable.");
      }
    });

    return () => {
      active = false;
      void channel.unsubscribe();
    };
  }, [authUserId, projectId, refreshUnread]);

  return (
    <Pressable
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      onPress={() =>
        router.push({
          pathname: "/client-project/chat/[id]",
          params: { id: projectId },
        })
      }
      accessibilityRole="button"
      accessibilityLabel={`Open chat for this project${unread ? `, ${unread} unread message${unread === 1 ? "" : "s"}` : ""}${message ? `, latest message: ${message.body}` : ""}`}
    >
      <View style={styles.icon}>
        <Ionicons name="chatbubble-ellipses-outline" size={22} color="#FF0033" />
      </View>
      <View style={styles.content}>
        <Text style={styles.title}>Project chat</Text>
        {error ? (
          <Text numberOfLines={1} style={styles.preview}>
            Chat preview unavailable. Tap to open.
          </Text>
        ) : message ? (
          <>
            <Text numberOfLines={1} style={styles.preview}>
              {message.sender_id === userId ? "You: " : "Team: "}
              {message.body}
            </Text>
            <Text style={styles.time}>{formatTime(message.created_at)}</Text>
          </>
        ) : (
          <Text style={styles.preview}>Start a conversation with our team</Text>
        )}
      </View>
      {unread > 0 && (
        <View
          style={styles.badge}
          accessibilityLabel={`${unread} unread message${unread === 1 ? "" : "s"}`}
        >
          <Text style={styles.badgeText}>
            {unread > 99 ? "99+" : unread}
          </Text>
        </View>
      )}
      <Ionicons name="chevron-forward" size={20} color="#888888" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 18,
    marginBottom: 20,
    padding: 18,
    backgroundColor: "#191919",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#303030",
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  pressed: {
    opacity: 0.8,
  },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "#302027",
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flex: 1,
    gap: 4,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
  },
  preview: {
    color: "#AAAAAA",
    fontSize: 12,
  },
  time: {
    color: "#777777",
    fontSize: 10,
  },
  badge: {
    backgroundColor: "#FF0033",
    borderRadius: 20,
    minWidth: 24,
    paddingHorizontal: 6,
    paddingVertical: 4,
    alignItems: "center",
  },
  badgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "800",
  },
});
