import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { router, useFocusEffect, useLocalSearchParams, type ErrorBoundaryProps } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { RealtimeChannel } from "@supabase/supabase-js";
import {
  fetchProjectMessages,
  markChatRead,
  PROJECT_MESSAGES_PAGE_SIZE,
  sendProjectMessage,
  subscribeToProjectMessages,
  type ProjectMessage,
} from "../../../lib/project-chat";
import { supabase } from "../../../lib/supabase";

function mergeMessages(
  current: ProjectMessage[],
  incoming: ProjectMessage[],
) {
  const messages = new Map(
    [...current, ...incoming].map((message) => [message.id, message]),
  );
  return [...messages.values()].sort(
    (left, right) =>
      left.created_at.localeCompare(right.created_at) ||
      left.id.localeCompare(right.id),
  );
}

export default function ClientProjectChat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<ProjectMessage>>(null);
  const loadRequestRef = useRef(0);
  const authUserIdRef = useRef<string | null>(null);
  const authInitializedRef = useRef(false);
  const hasLoadedMessagesRef = useRef(false);
  const loadedProjectIdRef = useRef<string | null>(null);
  const scrollToEndRef = useRef(false);
  const [messages, setMessages] = useState<ProjectMessage[]>([]);
  const [userId, setUserId] = useState("");
  const [authUserId, setAuthUserId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [hasOlderMessages, setHasOlderMessages] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const loadMessages = useCallback(async () => {
    const requestId = ++loadRequestRef.current;
    if (!id) {
      setError("Invalid project.");
      setLoading(false);
      return;
    }

    if (loadedProjectIdRef.current !== id) {
      loadedProjectIdRef.current = id;
      hasLoadedMessagesRef.current = false;
      setMessages([]);
      setHasOlderMessages(true);
    }

    try {
      const result = await fetchProjectMessages(id);
      if (requestId !== loadRequestRef.current) return;
      if (!hasLoadedMessagesRef.current) {
        scrollToEndRef.current = true;
        setHasOlderMessages(result.hasMore);
      }
      setMessages((current) => mergeMessages(current, result.messages));
      setUserId(result.userId);
      hasLoadedMessagesRef.current = true;
      setError("");
      // A read-position failure must not discard a successfully loaded thread.
      try {
        await markChatRead(id);
      } catch {
        if (requestId === loadRequestRef.current) {
          setError("Messages loaded, but the read status could not be saved.");
        }
      }
    } catch (reason: unknown) {
      if (requestId === loadRequestRef.current) {
        setMessages([]);
        setError(
          reason instanceof Error ? reason.message : "Unable to load messages.",
        );
      }
    } finally {
      if (requestId === loadRequestRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [id]);

  useEffect(() => {
    if (!supabase) return;

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextUserId = session?.user.id ?? null;
      const changed =
        authInitializedRef.current && nextUserId !== authUserIdRef.current;
      authInitializedRef.current = true;
      authUserIdRef.current = nextUserId;
      setAuthUserId(nextUserId);
      if (changed) {
        loadRequestRef.current += 1;
        hasLoadedMessagesRef.current = false;
        loadedProjectIdRef.current = null;
        setMessages([]);
        setUserId("");
        setHasOlderMessages(Boolean(nextUserId));
        setLoading(Boolean(nextUserId));
      }
    });

    return () => data.subscription.unsubscribe();
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      void loadMessages();
      return () => { loadRequestRef.current += 1; };
    }, [loadMessages]),
  );

  useEffect(() => {
    if (!id || !authUserId) return;

    let active = true;
    let channel: RealtimeChannel | null = null;
    const timer = setTimeout(() => {
      channel = subscribeToProjectMessages(id, authUserId, (incoming) => {
        if (!active) return;
        scrollToEndRef.current = true;
        setMessages((current) =>
          mergeMessages(current, [incoming]),
        );
      }, (status) => {
        if (!active) return;
        if (status === "SUBSCRIBED") {
          setError("");
          void loadMessages();
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          setError("Live updates unavailable. Pull to refresh for new messages.");
        }
      });
    }, 0);

    return () => {
      active = false;
      clearTimeout(timer);
      if (channel) void channel.unsubscribe();
    };
  }, [authUserId, id, loadMessages]);

  function scrollToLatestAfterLayout() {
    if (!scrollToEndRef.current || messages.length === 0) return;
    scrollToEndRef.current = false;
    listRef.current?.scrollToEnd({ animated: false });
  }

  async function loadOlderMessages() {
    const oldestMessage = messages[0];
    if (
      !id ||
      !oldestMessage ||
      !hasOlderMessages ||
      loadingOlder
    ) {
      return;
    }

    setLoadingOlder(true);
    const requestedUserId = authUserId;
    try {
      const result = await fetchProjectMessages(id, {
        created_at: oldestMessage.created_at,
        id: oldestMessage.id,
      });
      if (authUserIdRef.current !== requestedUserId) return;
      setMessages((current) => mergeMessages(result.messages, current));
      setHasOlderMessages(result.messages.length === PROJECT_MESSAGES_PAGE_SIZE);
    } catch (reason: unknown) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Unable to load earlier messages.",
      );
    } finally {
      setLoadingOlder(false);
    }
  }

  async function sendMessage() {
    if (!id || !draft.trim() || sending) return;
    setSending(true);
    setError("");

    try {
      const sent = await sendProjectMessage(id, draft);
      scrollToEndRef.current = true;
      setMessages((current) => mergeMessages(current, [sent]));
      setUserId(sent.sender_id);
      setDraft("");
    } catch (reason: unknown) {
      setError(
        reason instanceof Error ? reason.message : "Unable to send message.",
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={insets.top}
    >
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <Pressable
          style={styles.back}
          onPress={() => {
            if (router.canGoBack()) router.back();
            else router.replace("/(tabs)/account");
          }}
          accessibilityRole="button"
          accessibilityLabel="Back to project"
        >
          <Ionicons name="arrow-back" size={21} color="#FFFFFF" />
        </Pressable>
        <View style={styles.headerText}>
          <Text style={styles.eyebrow}>AFTER HOURS / PROJECT</Text>
          <Text style={styles.title}>Project chat</Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color="#FF0033" size="large" />
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(message) => message.id}
          contentContainerStyle={styles.messageList}
          style={styles.list}
          maintainVisibleContentPosition={{ minIndexForVisible: 1 }}
          onContentSizeChange={scrollToLatestAfterLayout}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                void loadMessages();
              }}
              tintColor="#FF0033"
            />
          }
          ListEmptyComponent={
            <Text style={styles.empty}>
              No messages yet. Send a message to your project team.
            </Text>
          }
          ListHeaderComponent={
            hasOlderMessages ? (
              <Pressable
                style={styles.loadEarlier}
                onPress={() => void loadOlderMessages()}
                disabled={loadingOlder}
                accessibilityRole="button"
                accessibilityLabel="Load earlier messages"
              >
                {loadingOlder ? (
                  <ActivityIndicator color="#FF8198" size="small" />
                ) : (
                  <Text style={styles.loadEarlierText}>
                    Load earlier messages
                  </Text>
                )}
              </Pressable>
            ) : undefined
          }
          renderItem={({ item }) => {
            const ownMessage = item.sender_id === userId;
            return (
              <View
                style={[
                  styles.message,
                  ownMessage ? styles.ownMessage : styles.teamMessage,
                ]}
              >
                <Text style={styles.sender}>
                  {ownMessage ? "You" : "After Hours team"}
                </Text>
                <Text style={styles.body}>{item.body}</Text>
                <Text style={styles.time}>
                  {new Date(item.created_at).toLocaleString()}
                </Text>
              </View>
            );
          }}
        />
      )}

      {error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}

      <View style={[styles.composer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <TextInput
          style={styles.input}
          value={draft}
          onChangeText={setDraft}
          placeholder="Write a message..."
          placeholderTextColor="#888888"
          multiline
          maxLength={2000}
          accessibilityLabel="Message"
          editable={!sending}
        />
        <Pressable
          style={[styles.sendButton, (!draft.trim() || sending) && styles.disabled]}
          onPress={() => void sendMessage()}
          disabled={!draft.trim() || sending}
          accessibilityRole="button"
          accessibilityLabel="Send message"
        >
          {sending ? (
            <ActivityIndicator color="#111111" />
          ) : (
            <Ionicons name="send" size={19} color="#111111" />
          )}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return (
    <View style={[styles.screen, styles.center, { padding: 24, gap: 20 }]}>
      <Text style={styles.title}>Chat could not open</Text>
      <Text style={styles.error} accessibilityRole="alert">{error.message}</Text>
      <Pressable accessibilityRole="button" onPress={() => void retry()}>
        <Text style={styles.loadEarlierText}>Try again</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={() => router.replace("/(tabs)/account")}>
        <Text style={styles.loadEarlierText}>Back to account</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "transparent",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 18,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#292929",
  },
  back: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#222222",
    alignItems: "center",
    justifyContent: "center",
  },
  headerText: {
    gap: 4,
  },
  eyebrow: {
    color: "#FF0033",
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.2,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "800",
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  list: {
    flex: 1,
  },
  messageList: {
    flexGrow: 1,
    justifyContent: "flex-end",
    paddingHorizontal: 16,
    paddingVertical: 18,
    gap: 12,
  },
  loadEarlier: {
    alignSelf: "center",
    minHeight: 40,
    justifyContent: "center",
    paddingHorizontal: 14,
    marginBottom: 8,
  },
  loadEarlierText: {
    color: "#FF8198",
    fontSize: 12,
    fontWeight: "700",
  },
  empty: {
    color: "#AAAAAA",
    fontSize: 14,
    lineHeight: 22,
    textAlign: "center",
    paddingHorizontal: 24,
  },
  message: {
    maxWidth: "86%",
    borderRadius: 16,
    padding: 13,
    gap: 6,
  },
  ownMessage: {
    alignSelf: "flex-end",
    backgroundColor: "#41202A",
  },
  teamMessage: {
    alignSelf: "flex-start",
    backgroundColor: "#202020",
  },
  sender: {
    color: "#FF8198",
    fontSize: 11,
    fontWeight: "800",
  },
  body: {
    color: "#FFFFFF",
    fontSize: 15,
    lineHeight: 22,
  },
  time: {
    color: "#999999",
    fontSize: 10,
    alignSelf: "flex-end",
  },
  error: {
    color: "#FF8198",
    fontSize: 12,
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  composer: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 10,
    paddingHorizontal: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#292929",
    backgroundColor: "#111111",
  },
  input: {
    flex: 1,
    maxHeight: 120,
    minHeight: 46,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 16,
    backgroundColor: "#242424",
    color: "#FFFFFF",
    fontSize: 15,
  },
  sendButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FF0033",
  },
  disabled: {
    opacity: 0.5,
  },
});
