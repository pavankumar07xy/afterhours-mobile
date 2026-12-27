import type { RealtimeChannel } from "@supabase/supabase-js";
import { fetchClientProject } from "./client-projects";
import { supabase } from "./supabase";

export type ProjectMessage = {
  id: string;
  project_id: string;
  sender_id: string;
  body: string;
  created_at: string;
};

export const PROJECT_MESSAGES_PAGE_SIZE = 50;

// The preview and full chat can be mounted together in the same navigator.
// Supabase reuses channels by name; each subscriber needs a separate channel.
let subscriptionSequence = 0;

type MessageCursor = Pick<ProjectMessage, "created_at" | "id">;

export async function getCurrentChatUser() {
  if (!supabase) throw new Error("Supabase is not configured.");

  const { data, error } = await supabase.auth.getUser();
  if (error) throw error;
  if (!data.user) throw new Error("Please sign in to use project chat.");
  return data.user;
}

async function verifyClientProject(projectId: string) {
  const project = await fetchClientProject(projectId);
  if (!project) throw new Error("Project unavailable.");
  return project;
}

export async function fetchProjectMessages(
  projectId: string,
  before?: MessageCursor,
) {
  if (!supabase) throw new Error("Supabase is not configured.");
  const user = await getCurrentChatUser();
  await verifyClientProject(projectId);

  let query = supabase
    .from("project_messages")
    .select("id,project_id,sender_id,body,created_at")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(PROJECT_MESSAGES_PAGE_SIZE);

  if (before) {
    query = query.or(
      `created_at.lt.${before.created_at},and(created_at.eq.${before.created_at},id.lt.${before.id})`,
    );
  }

  const { data, error } = await query;

  if (error) throw error;
  return {
    messages: ((data ?? []) as ProjectMessage[]).reverse(),
    hasMore: (data?.length ?? 0) === PROJECT_MESSAGES_PAGE_SIZE,
    userId: user.id,
  };
}

export async function fetchProjectChatPreview(projectId: string) {
  if (!supabase) throw new Error("Supabase is not configured.");
  await getCurrentChatUser();
  await verifyClientProject(projectId);

  const { data, error } = await supabase
    .from("project_messages")
    .select("id,project_id,sender_id,body,created_at")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data as ProjectMessage | null;
}

export async function sendProjectMessage(
  projectId: string,
  body: string,
): Promise<ProjectMessage> {
  if (!supabase) throw new Error("Supabase is not configured.");
  const text = body.trim();
  if (text.length === 0 || text.length > 2000) {
    throw new Error("Message must contain 1–2,000 characters.");
  }

  const user = await getCurrentChatUser();
  await verifyClientProject(projectId);

  const { data, error } = await supabase
    .from("project_messages")
    .insert({
      project_id: projectId,
      sender_id: user.id,
      body: text,
    })
    .select("id,project_id,sender_id,body,created_at")
    .single();

  if (error) throw error;
  return data as ProjectMessage;
}

export function subscribeToProjectMessages(
  projectId: string,
  userId: string,
  onInsert: (message: ProjectMessage) => void,
  onStatus?: (status: string) => void,
): RealtimeChannel {
  if (!supabase) throw new Error("Supabase is not configured.");

  return supabase
    .channel(`project-messages-${projectId}-${userId}-${++subscriptionSequence}`)
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "project_messages",
        filter: `project_id=eq.${projectId}`,
      },
      (payload) => {
        const row = payload.new;
        if (
          typeof row.id === "string" &&
          typeof row.project_id === "string" &&
          typeof row.sender_id === "string" &&
          typeof row.body === "string" &&
          typeof row.created_at === "string"
        ) {
          onInsert({
            id: row.id,
            project_id: row.project_id,
            sender_id: row.sender_id,
            body: row.body,
            created_at: row.created_at,
          });
        }
      },
    )
    .subscribe((status) => onStatus?.(status));
}

export async function markChatRead(projectId: string) {
  if (!supabase) throw new Error("Supabase is not configured.");
  const user = await getCurrentChatUser();
  await verifyClientProject(projectId);

  const { error } = await supabase.from("project_chat_reads").upsert(
    {
      project_id: projectId,
      user_id: user.id,
      last_read_at: new Date().toISOString(),
    },
    { onConflict: "project_id,user_id" },
  );
  if (error) throw error;
}

export async function getUnreadCount(projectId: string) {
  if (!supabase) throw new Error("Supabase is not configured.");
  const user = await getCurrentChatUser();
  await verifyClientProject(projectId);

  const { data: read, error: readError } = await supabase
    .from("project_chat_reads")
    .select("last_read_at")
    .eq("project_id", projectId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (readError) throw readError;

  let query = supabase
    .from("project_messages")
    .select("id", { count: "exact", head: true })
    .eq("project_id", projectId)
    .neq("sender_id", user.id);
  if (read) query = query.gt("created_at", read.last_read_at);

  const { count, error } = await query;
  if (error) throw error;
  return count ?? 0;
}
